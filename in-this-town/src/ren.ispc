// "In This Town" CPU renderer. Engine format: original creator on X @Nullholt (CC-BY-4.0).
// Visibility buffer raster -> deferred 16-wide shading -> transparent pass -> post.
// All world data is SoA per triangle corner so that shading gathers only what is visible.


struct Scene {
  int ntri;
  const float *P;        // ntri*9 world positions
  const float *N;        // ntri*9 world normals
  const float *UV;       // ntri*6 texture coords
  const float *O;        // ntri*9 object space positions (procedural detail)
  const int *M;          // ntri material id
  const float *mat;      // nmat*MS material table
  const float *tex;      // texture atlas pool, linear RGBA float
  const int *texinfo;    // ntex*3: offset, w, h
  // camera
  float eye[3], R[3], U[3], F[3];
  float fx, fy;          // focal / half extents
  int W, H;
  // lights
  float sunD[3], sunC[3], skyD[3], skyC[3];
  float shM0[16], shM1[16];
  const float *sh0; const float *sh1; int shN;
  float shSoft0, shSoft1;
  int nl; const float *lights; // nl*8: pos, radius, color, pad
  // gi probe grid, ambient cube (6 dirs * rgb)
  const float *gi; int gx, gy, gz; float gmin[3], gcell; float giGain;
  // environment
  float zen[3], hor[3], gnd[3];
  float fogC[3], fogD;
  // mirror
  const float *mir; float mirY; int mirOn;
  int reflectPass;
};
#define MS 20
// mat: 0-2 rgb,3 rough,4 spec,5 metal,6-8 emissive,9 pattern,10 pscale,11 pamt,12 tex,13 kind,14 alpha,15 mirror,16-18 rgb2,19 clearcoat

static inline float sat(float x) { return clamp(x, 0.0f, 1.0f); }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline float sstep(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
// pow that can never see a negative base
static inline float spow(float a, float b) { return pow(max(a, 1e-6f), b); }
static inline float fracf(float x) { return x - floor(x); }

static inline float hash3(int x, int y, int z) {
  unsigned int h = (unsigned int)x * 374761393u + (unsigned int)y * 668265263u + (unsigned int)z * 2147483647u;
  h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16;
  return (float)(h & 0xffffff) * (1.0f / 16777215.0f);
}
static float noise3(float x, float y, float z) {
  int ix = (int)floor(x), iy = (int)floor(y), iz = (int)floor(z);
  float fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  float a = mixf(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), fx);
  float b = mixf(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), fx);
  float c = mixf(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), fx);
  float d = mixf(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), fx);
  return mixf(mixf(a, b, fy), mixf(c, d, fy), fz);
}
static float fbm(float x, float y, float z) {
  return 0.55f * noise3(x, y, z) + 0.28f * noise3(x * 2.1f, y * 2.1f, z * 2.1f) + 0.17f * noise3(x * 4.3f, y * 4.3f, z * 4.3f);
}

// ---------------------------------------------------------------- raster
// M is a row major world->clip matrix. ortho=true skips the w divide.
export void raster(uniform int ntri, const uniform float P[], const uniform int8 skip[],
                   const uniform float M[], uniform int W, uniform int H,
                   uniform float zb[], uniform int ib[], uniform float clipY, uniform int cull) {
  for (uniform int t = 0; t < ntri; t++) {
    if (skip[t]) continue;
    const uniform float *uniform p = &P[t * 9];
    if (p[1] < clipY && p[4] < clipY && p[7] < clipY) continue;
    uniform float cx[4], cy[4], cw[4];
    uniform float ix[3], iy[3], iw[3];
    uniform int nin = 0;
    for (uniform int k = 0; k < 3; k++) {
      uniform float x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2];
      ix[k] = M[0] * x + M[1] * y + M[2] * z + M[3];
      iy[k] = M[4] * x + M[5] * y + M[6] * z + M[7];
      iw[k] = M[12] * x + M[13] * y + M[14] * z + M[15];
    }
    if ((ix[0] < -iw[0] && ix[1] < -iw[1] && ix[2] < -iw[2]) || (ix[0] > iw[0] && ix[1] > iw[1] && ix[2] > iw[2]) ||
        (iy[0] < -iw[0] && iy[1] < -iw[1] && iy[2] < -iw[2]) || (iy[0] > iw[0] && iy[1] > iw[1] && iy[2] > iw[2])) continue;
    // near clip on w
    const uniform float nw = 0.02f;
    for (uniform int k = 0; k < 3; k++) {
      uniform int j = (k + 1) % 3;
      uniform bool a = iw[k] > nw, b = iw[j] > nw;
      if (a) { cx[nin] = ix[k]; cy[nin] = iy[k]; cw[nin] = iw[k]; nin++; }
      if (a != b) {
        uniform float s = (nw - iw[k]) / (iw[j] - iw[k]);
        cx[nin] = ix[k] + s * (ix[j] - ix[k]); cy[nin] = iy[k] + s * (iy[j] - iy[k]); cw[nin] = nw; nin++;
      }
    }
    if (nin < 3) continue;
    for (uniform int f = 0; f < nin - 2; f++) {
      uniform int q1 = f + 1, q2 = f + 2;
      uniform float w0 = 1 / cw[0], w1 = 1 / cw[q1], w2 = 1 / cw[q2];
      uniform float x0 = (cx[0] * w0 * 0.5f + 0.5f) * W, y0 = (0.5f - cy[0] * w0 * 0.5f) * H;
      uniform float x1 = (cx[q1] * w1 * 0.5f + 0.5f) * W, y1 = (0.5f - cy[q1] * w1 * 0.5f) * H;
      uniform float x2 = (cx[q2] * w2 * 0.5f + 0.5f) * W, y2 = (0.5f - cy[q2] * w2 * 0.5f) * H;
      uniform float area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (area == 0) continue;
      if (cull == 1 && area > 0) continue;
      uniform float ia = 1 / area;
      uniform int xa = max(0, (uniform int)floor(min(x0, min(x1, x2)) - 0.5f)), xb = min(W - 1, (uniform int)ceil(max(x0, max(x1, x2)) - 0.5f));
      uniform int ya = max(0, (uniform int)floor(min(y0, min(y1, y2)) - 0.5f)), yb = min(H - 1, (uniform int)ceil(max(y0, max(y1, y2)) - 0.5f));
      if (xa > xb || ya > yb) continue;
      uniform float a1x = (y2 - y0) * ia, a1y = -(x2 - x0) * ia;
      uniform float a2x = -(y1 - y0) * ia, a2y = (x1 - x0) * ia;
      for (uniform int y = ya; y <= yb; y++) {
        uniform float dy = y + 0.5f - y0;
        foreach (x = xa ... xb + 1) {
          float dx = x + 0.5f - x0;
          float b1 = dx * a1x + dy * a1y, b2 = dx * a2x + dy * a2y; float b0 = 1 - b1 - b2;
          if (b0 >= -1e-5f && b1 >= -1e-5f && b2 >= -1e-5f) {
            float iz = b0 * w0 + b1 * w1 + b2 * w2; // 1/w, larger is nearer
            if (iz > zb[y * W + x]) { zb[y * W + x] = iz; ib[y * W + x] = t; }
          }
        }
      }
    }
  }
}

// Orthographic depth raster for shadow maps: stores nearest depth (small = near light)
export void shadow(uniform int ntri, const uniform float P[], const uniform int8 skip[],
                   const uniform float M[], uniform int N, uniform float zb[]) {
  foreach (i = 0 ... N * N) zb[i] = 1e9f;
  for (uniform int t = 0; t < ntri; t++) {
    if (skip[t]) continue;
    const uniform float *uniform p = &P[t * 9];
    uniform float x[3], y[3], z[3];
    for (uniform int k = 0; k < 3; k++) {
      uniform float a = p[k * 3], b = p[k * 3 + 1], c = p[k * 3 + 2];
      x[k] = (M[0] * a + M[1] * b + M[2] * c + M[3]) * N;
      y[k] = (M[4] * a + M[5] * b + M[6] * c + M[7]) * N;
      z[k] = M[8] * a + M[9] * b + M[10] * c + M[11];
    }
    uniform float area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
    if (abs(area) < 1e-9f) continue;
    uniform float ia = 1 / area;
    uniform int xa = max(0, (uniform int)floor(min(x[0], min(x[1], x[2])) - 0.5f)), xb = min(N - 1, (uniform int)ceil(max(x[0], max(x[1], x[2])) - 0.5f));
    uniform int ya = max(0, (uniform int)floor(min(y[0], min(y[1], y[2])) - 0.5f)), yb = min(N - 1, (uniform int)ceil(max(y[0], max(y[1], y[2])) - 0.5f));
    for (uniform int j = ya; j <= yb; j++) {
      uniform float dy = j + 0.5f - y[0];
      foreach (i = xa ... xb + 1) {
        float dx = i + 0.5f - x[0];
        float b1 = (dx * (y[2] - y[0]) - dy * (x[2] - x[0])) * ia;
        float b2 = (dy * (x[1] - x[0]) - dx * (y[1] - y[0])) * ia;
        if (b1 >= 0 && b2 >= 0 && b1 + b2 <= 1) {
          float d = z[0] + b1 * (z[1] - z[0]) + b2 * (z[2] - z[0]);
          if (d < zb[j * N + i]) zb[j * N + i] = d;
        }
      }
    }
  }
}

static float pcf(const uniform float *uniform sh, uniform int N, const uniform float *uniform M,
                 float x, float y, float z, uniform float soft, float bias, float rot) {
  float u = (M[0] * x + M[1] * y + M[2] * z + M[3]) * N, v = (M[4] * x + M[5] * y + M[6] * z + M[7]) * N;
  float d = M[8] * x + M[9] * y + M[10] * z + M[11] - bias;
  if (u < 2 || v < 2 || u > N - 3 || v > N - 3) return 1;
  float s = 0;
  for (uniform int k = 0; k < 16; k++) {
    float r = sqrt((k + 0.5f) / 16.0f) * soft, a = k * 2.399963f + rot;
    int i = clamp((int)(u + r * cos(a)), 0, N - 1), j = clamp((int)(v + r * sin(a)), 0, N - 1);
    s += select(sh[j * N + i] > d, 1.0f, 0.0f);
  }
  return s * (1.0f / 16);
}

struct V3 { float x, y, z; };
static inline V3 v3(float x, float y, float z) { V3 r; r.x = x; r.y = y; r.z = z; return r; }
static inline V3 nrm(V3 a) { float l = rsqrt(max(a.x * a.x + a.y * a.y + a.z * a.z, 1e-12f)); return v3(a.x * l, a.y * l, a.z * l); }
static inline float dt(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }

static V3 gilook(const uniform Scene *uniform s, V3 p, V3 n) {
  float x = clamp((p.x - s->gmin[0]) / s->gcell, 0.0f, s->gx - 1.001f);
  float y = clamp((p.y - s->gmin[1]) / s->gcell, 0.0f, s->gy - 1.001f);
  float z = clamp((p.z - s->gmin[2]) / s->gcell, 0.0f, s->gz - 1.001f);
  int ix = (int)x, iy = (int)y, iz = (int)z;
  float fx = x - ix, fy = y - iy, fz = z - iz;
  float nx = n.x * n.x, ny = n.y * n.y, nz = n.z * n.z;
  int dx = select(n.x > 0, 0, 1), dy = select(n.y > 0, 2, 3), dz = select(n.z > 0, 4, 5);
  V3 c = v3(0, 0, 0); float ws = 1e-5f;
  for (uniform int k = 0; k < 8; k++) {
    uniform int ox = k & 1, oy = (k >> 1) & 1, oz = k >> 2;
    float w = (ox ? fx : 1 - fx) * (oy ? fy : 1 - fy) * (oz ? fz : 1 - fz);
    int b = (((iz + oz) * s->gy + iy + oy) * s->gx + ix + ox) * 19;
    #pragma ignore warning(perf)
    float ok = s->gi[b + 18]; // probes buried in geometry carry 0 weight
    w *= ok; ws += w;
    #pragma ignore warning(perf)
    c.x += w * (nx * s->gi[b + dx * 3] + ny * s->gi[b + dy * 3] + nz * s->gi[b + dz * 3]);
    #pragma ignore warning(perf)
    c.y += w * (nx * s->gi[b + dx * 3 + 1] + ny * s->gi[b + dy * 3 + 1] + nz * s->gi[b + dz * 3 + 1]);
    #pragma ignore warning(perf)
    c.z += w * (nx * s->gi[b + dx * 3 + 2] + ny * s->gi[b + dy * 3 + 2] + nz * s->gi[b + dz * 3 + 2]);
  }
  float g = s->giGain / ws;
  return v3(c.x * g, c.y * g, c.z * g);
}

static V3 env(const uniform Scene *uniform s, V3 d) {
  float up = sat(d.y), dn = sat(-d.y);
  float a = spow(up, 0.55f), b = spow(dn, 0.4f);
  V3 c = v3(mixf(s->hor[0], s->zen[0], a), mixf(s->hor[1], s->zen[1], a), mixf(s->hor[2], s->zen[2], a));
  c = v3(mixf(c.x, s->gnd[0], b), mixf(c.y, s->gnd[1], b), mixf(c.z, s->gnd[2], b));
  float sd = sat(-(d.x * s->sunD[0] + d.y * s->sunD[1] + d.z * s->sunD[2]));
  float g = 0.10f * spow(sd, 24.0f) + 0.035f * spow(sd, 5.0f);
  return v3(c.x + g * s->sunC[0], c.y + g * s->sunC[1], c.z + g * s->sunC[2]);
}

#pragma ignore warning(perf)
static void texlook(const uniform Scene *uniform s, int id, float u, float v, float &r, float &g, float &b, float &a) {
  int off = s->texinfo[id * 3], w = s->texinfo[id * 3 + 1], h = s->texinfo[id * 3 + 2];
  float x = clamp(u * w - 0.5f, 0.0f, w - 1.001f), y = clamp((1 - v) * h - 0.5f, 0.0f, h - 1.001f);
  int ix = (int)x, iy = (int)y; float fx = x - ix, fy = y - iy;
  int o = off + (iy * w + ix) * 4; int o2 = o + w * 4;
  float w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
  r = s->tex[o] * w0 + s->tex[o + 4] * w1 + s->tex[o2] * w2 + s->tex[o2 + 4] * w3;
  g = s->tex[o + 1] * w0 + s->tex[o + 5] * w1 + s->tex[o2 + 1] * w2 + s->tex[o2 + 5] * w3;
  b = s->tex[o + 2] * w0 + s->tex[o + 6] * w1 + s->tex[o2 + 2] * w2 + s->tex[o2 + 6] * w3;
  a = s->tex[o + 3] * w0 + s->tex[o + 7] * w1 + s->tex[o2 + 3] * w2 + s->tex[o2 + 7] * w3;
}

// Procedural surface detail. (o)=object position, (q)=dominant-axis plane coords. Returns mix to colour2, height.
static void pattern(int pat, float a, float b, V3 o, float fw, float &m, float &h, float &rg) {
  m = 0; h = 0; rg = 0;
  float det = sat(1.0f - fw * 1.6f); // fade detail that is under a pixel
  if (pat == 1) { // knit: V stitches
    float row = b * 1.0f, col = a * 1.0f; float cx = abs(fracf(col) - 0.5f);
    float y = fracf(row + cx * 0.9f);
    float st = 1 - abs(y - 0.5f) * 2, si = 1 - spow(abs(cx - 0.25f) * 4, 2.0f);
    h = sat(st * 0.9f) * sat(si + 0.25f) * det; m = (1 - h) * 0.5f * det + (1 - det) * 0.25f;
  } else if (pat == 2) { // wood planks
    float pl = floor(a); float e = abs(fracf(a) - 0.5f) * 2; float hsh = hash3((int)pl, 7, 3);
    float g = fbm(a * 5 + hsh * 40, b * 0.45f + hsh * 13, hsh * 9);
    float gr = 0.5f + 0.5f * sin((g * 9 + a * 6) * 3.1f);
    m = sat(gr * 0.45f + (hsh - 0.5f) * 0.6f + 0.2f) ; h = -sstep(0.93f, 0.99f, e) * 1.6f + gr * 0.12f; m = max(m, sstep(0.93f, 0.985f, e)); rg = (gr - 0.5f) * 0.12f;
  } else if (pat == 3) { // checker marble
    int c = ((int)floor(a) + (int)floor(b)) & 1; float v = fbm(a * 1.7f, b * 1.7f, c * 5.0f);
    float ve = 1 - sstep(0.0f, 0.06f, abs(v - 0.5f)); m = c == 0 ? ve * 0.25f : 1 - ve * 0.2f;
    float e = max(abs(fracf(a) - 0.5f), abs(fracf(b) - 0.5f)) * 2; h = -sstep(0.96f, 0.995f, e);
  } else if (pat == 4) { // brick
    float r = floor(b); float aa = a * 0.5f + 0.5f * ((int)r & 1); float ex = abs(fracf(aa) - 0.5f) * 2, ey = abs(fracf(b) - 0.5f) * 2;
    float mo = max(sstep(0.90f, 0.95f, ex), sstep(0.80f, 0.90f, ey)); float hs = hash3((int)floor(aa), (int)r, 5);
    float n = noise3(a * 7, b * 7, 1.0f); m = max(mo, 0.35f * (hs - 0.4f) + 0.15f * n); h = -mo * 1.4f + n * 0.3f; rg = 0.05f;
  } else if (pat == 5) { // wet asphalt
    float n = fbm(a * 0.6f, b * 0.6f, 2.0f), f = noise3(a * 16, b * 16, 4.0f);
    m = f * 0.5f * det + 0.2f; float pud = sstep(0.42f, 0.56f, n); h = f * 0.5f * (1 - pud) * det; rg = mixf(0.15f, -0.4f, pud);
  } else if (pat == 6) { // hair strands
    float n = noise3(a * 3.0f, b * 0.35f, o.z * 0.5f), f = noise3(a * 11.0f, b * 0.5f, 3.0f);
    m = sat(n * 0.55f + f * 0.45f); h = (f * 0.8f + n * 0.7f) * det; rg = (f - 0.5f) * 0.12f;
  } else if (pat == 7) { // leather
    float n = noise3(a * 4, b * 4, o.z * 4), f = noise3(a * 9, b * 9, 1.0f); m = n * 0.4f; h = (1 - abs(n - 0.5f) * 2) * 0.5f + f * 0.25f;
  } else if (pat == 8) { // paper
    float n = noise3(a * 9, b * 9, 0.0f); m = n * 0.12f; h = n * 0.12f;
  } else if (pat == 9) { // plaid
    float pa = fracf(a), pb = fracf(b); float s1 = sstep(0.30f, 0.33f, pa) - sstep(0.62f, 0.65f, pa), s2 = sstep(0.30f, 0.33f, pb) - sstep(0.62f, 0.65f, pb);
    float t1 = sstep(0.06f, 0.08f, pa) - sstep(0.12f, 0.14f, pa), t2 = sstep(0.06f, 0.08f, pb) - sstep(0.12f, 0.14f, pb);
    m = sat(0.42f * s1 + 0.42f * s2 + 0.6f * max(t1, t2)); h = (noise3(a * 40, b * 40, 0) - 0.5f) * 0.35f * det;
  } else if (pat == 10) { // woven wool / canvas
    float w = sin(a * 6.283f) * sin(b * 6.283f); float n = noise3(a * 0.8f, b * 0.8f, o.z); m = sat(0.25f + 0.25f * w * det + 0.3f * (n - 0.5f)); h = w * 0.45f * det;
  } else if (pat == 11) { // plaster
    float n = fbm(a * 1.2f, b * 1.2f, o.z); m = n * 0.3f; h = n * 0.5f + noise3(a * 9, b * 9, 2.0f) * 0.2f * det;
  } else if (pat == 12) { // shingles
    float r = floor(b); float aa = a + 0.5f * ((int)r & 1); float y = fracf(b), x = abs(fracf(aa) - 0.5f) * 2; float hs = hash3((int)floor(aa), (int)r, 9);
    m = max(sstep(0.92f, 0.98f, x), 1 - sstep(0.0f, 0.12f, y)) * 0.8f + hs * 0.3f; h = -y * 0.9f - sstep(0.92f, 0.98f, x);
  } else if (pat == 13) { // horizontal siding
    float y = fracf(b); m = (1 - sstep(0.0f, 0.08f, y)) * 0.9f + 0.12f * noise3(a * 0.8f, b * 6, 1.0f); h = y * 0.8f - 2 * (1 - sstep(0.0f, 0.06f, y));
  } else if (pat == 14) { // hex tile
    float x = a, y = b * 1.1547f; float ro = floor(y); float aa = x + 0.5f * ((int)ro & 1); float e = max(abs(fracf(aa) - 0.5f), abs(fracf(y) - 0.5f)) * 2;
    m = sstep(0.88f, 0.94f, e); h = -m; rg = m * 0.3f;
  } else if (pat == 15) { // stripes
    m = sstep(0.48f, 0.52f, fracf(a)) - sstep(0.98f, 1.0f, fracf(a));
  } else if (pat == 16) { // brushed metal
    float n = noise3(a * 0.7f, b * 28, 0.0f); m = n * 0.35f * det; h = n * 0.12f * det; rg = (n - 0.5f) * 0.15f;
  } else if (pat == 17) { // cobble
    float r = floor(b); float aa = a + 0.5f * ((int)r & 1); float x = (fracf(aa) - 0.5f) * 2, y = (fracf(b) - 0.5f) * 2; float d = spow(spow(abs(x), 4.0f) + spow(abs(y), 4.0f), 0.25f);
    float hs = hash3((int)floor(aa), (int)r, 2); m = max(sstep(0.82f, 0.96f, d), hs * 0.45f); h = sqrt(max(0.0f, 1 - d * d * 0.9f)) * 1.4f; rg = sstep(0.82f, 0.96f, d) * 0.2f;
  } else if (pat == 18) { // corduroy ribs
    float s = 0.5f + 0.5f * cos(a * 6.283f); h = s * det; m = (1 - s) * 0.5f * det + (1 - det) * 0.25f;
  } else if (pat == 19) { // denim twill
    float s = 0.5f + 0.5f * sin((a + b) * 6.283f); m = s * 0.4f * det + 0.35f * noise3(a * 0.3f, b * 0.3f, o.z); h = s * 0.4f * det;
  } else if (pat == 20) { // water ripples
    h = fbm(a, b * 0.6f, 0.0f) * 1.6f + noise3(a * 3.3f, b * 2.1f, 2.0f) * 0.5f; m = 0;
  }
}

// Shades one surface point. shading core used by opaque and transparent passes.
static void shadept(const uniform Scene *uniform s, int t, V3 P, V3 V, float b0, float b1, float b2, float dist,
                    float ao, float mx, float my, float rot, float &R, float &G, float &B, float &A, V3 &Nout) {
  #pragma ignore warning(perf)
  int m = s->M[t] * MS;
  int n9 = t * 9, n6 = t * 6;
  #pragma ignore warning(perf)
  V3 N = v3(s->N[n9] * b0 + s->N[n9 + 3] * b1 + s->N[n9 + 6] * b2, s->N[n9 + 1] * b0 + s->N[n9 + 4] * b1 + s->N[n9 + 7] * b2, s->N[n9 + 2] * b0 + s->N[n9 + 5] * b1 + s->N[n9 + 8] * b2);
  N = nrm(N);
  if (dt(N, V) < 0) { // two sided, but keep smooth silhouettes stable
    #pragma ignore warning(perf)
    V3 e1 = v3(s->P[n9 + 3] - s->P[n9], s->P[n9 + 4] - s->P[n9 + 1], s->P[n9 + 5] - s->P[n9 + 2]);
    #pragma ignore warning(perf)
    V3 e2 = v3(s->P[n9 + 6] - s->P[n9], s->P[n9 + 7] - s->P[n9 + 1], s->P[n9 + 8] - s->P[n9 + 2]);
    V3 g = v3(e1.y * e2.z - e1.z * e2.y, e1.z * e2.x - e1.x * e2.z, e1.x * e2.y - e1.y * e2.x);
    float facing = dt(g, V) * dt(g, N);
    if (facing < 0) { float k = 0 - dt(N, V) + 0.02f; N = nrm(v3(N.x + k * V.x, N.y + k * V.y, N.z + k * V.z)); }
    else N = v3(-N.x, -N.y, -N.z);
  }
  #pragma ignore warning(perf)
  float cr = s->mat[m], cg = s->mat[m + 1], cb = s->mat[m + 2], ro = s->mat[m + 3], sp = s->mat[m + 4], me = s->mat[m + 5];
  #pragma ignore warning(perf)
  float er = s->mat[m + 6], eg = s->mat[m + 7], eb = s->mat[m + 8];
  #pragma ignore warning(perf)
  int pat = (int)s->mat[m + 9]; int tx = (int)s->mat[m + 12];
  #pragma ignore warning(perf)
  float al = s->mat[m + 14], mirr = s->mat[m + 15], coat = s->mat[m + 19];
  float wet = 0;
  if (pat > 0) {
    #pragma ignore warning(perf)
    V3 o = v3(s->O[n9] * b0 + s->O[n9 + 3] * b1 + s->O[n9 + 6] * b2, s->O[n9 + 1] * b0 + s->O[n9 + 4] * b1 + s->O[n9 + 7] * b2, s->O[n9 + 2] * b0 + s->O[n9 + 5] * b1 + s->O[n9 + 8] * b2);
    #pragma ignore warning(perf)
    float ps = s->mat[m + 10], pa = s->mat[m + 11];
    float ax = abs(N.x), ay = abs(N.y), az = abs(N.z);
    #pragma ignore warning(perf)
    V3 oe1 = v3(s->O[n9 + 3] - s->O[n9], s->O[n9 + 4] - s->O[n9 + 1], s->O[n9 + 5] - s->O[n9 + 2]);
    #pragma ignore warning(perf)
    V3 oe2 = v3(s->O[n9 + 6] - s->O[n9], s->O[n9 + 7] - s->O[n9 + 1], s->O[n9 + 8] - s->O[n9 + 2]);
    V3 on = v3(abs(oe1.y * oe2.z - oe1.z * oe2.y), abs(oe1.z * oe2.x - oe1.x * oe2.z), abs(oe1.x * oe2.y - oe1.y * oe2.x));
    float a, b; V3 T1, T2;
    if (on.y >= on.x && on.y >= on.z) { a = o.x; b = o.z; }
    else if (on.x >= on.z) { a = o.z; b = o.y; }
    else { a = o.x; b = o.y; }
    float fw = dist * ps / (s->fy * s->H) * 2;
    float pm, ph, pr; pattern(pat, a * ps, b * ps, o, fw, pm, ph, pr);
    float eps = max(0.035f, fw * 0.7f); float m1, h1, r1, h2;
    pattern(pat, a * ps + eps, b * ps, o, fw, m1, h1, r1); pattern(pat, a * ps, b * ps + eps, o, fw, m1, h2, r1);
    float dax = clamp((h1 - ph) / eps, -3.0f, 3.0f) * 0.16f * pa, dbx = clamp((h2 - ph) / eps, -3.0f, 3.0f) * 0.16f * pa;
    // tangent frame from world normal
    if (ay > 0.8f) { T1 = v3(1, 0, 0); } else { T1 = nrm(v3(N.z, 0, -N.x)); }
    T2 = v3(N.y * T1.z - N.z * T1.y, N.z * T1.x - N.x * T1.z, N.x * T1.y - N.y * T1.x);
    N = nrm(v3(N.x - T1.x * dax - T2.x * dbx, N.y - T1.y * dax - T2.y * dbx, N.z - T1.z * dax - T2.z * dbx));
    #pragma ignore warning(perf)
    float r2 = s->mat[m + 16], g2 = s->mat[m + 17], bb2 = s->mat[m + 18];
    pm = sat(pm) ; cr = mixf(cr, r2, pm); cg = mixf(cg, g2, pm); cb = mixf(cb, bb2, pm);
    ro = clamp(ro + pr, 0.05f, 1.0f); if (pat == 5) wet = sat(-pr * 2.5f);
  }
  if (tx >= 0) {
    #pragma ignore warning(perf)
    float u = s->UV[n6] * b0 + s->UV[n6 + 2] * b1 + s->UV[n6 + 4] * b2, v = s->UV[n6 + 1] * b0 + s->UV[n6 + 3] * b1 + s->UV[n6 + 5] * b2;
    float r, g, b, a; texlook(s, tx, u, v, r, g, b, a);
    // premultiplied texture over base colour
    float k = 1 - a; cr = cr * k + r; cg = cg * k + g; cb = cb * k + b;
    if (er + eg + eb > 0) { er *= r; eg *= g; eb *= b; }
    if (al < 0) { al = a; }
  }
  Nout = N;
  float nv = max(dt(N, V), 0.02f);
  float f0r = mixf(0.04f * sp * 2, cr, me), f0g = mixf(0.04f * sp * 2, cg, me), f0b = mixf(0.04f * sp * 2, cb, me);
  float a2 = max(ro * ro, 0.004f); a2 *= a2;
  float dr = 0, dg = 0, db = 0, sr = 0, sg = 0, sb = 0;
  float bias = 0.012f + 0.03f * (1 - sat(abs(dt(N, v3(s->sunD[0], s->sunD[1], s->sunD[2])))));
  V3 Pn = v3(P.x + N.x * 0.015f, P.y + N.y * 0.015f, P.z + N.z * 0.015f);
  for (uniform int k = 0; k < s->nl + 2; k++) {
    V3 L; float lr, lg, lb, at = 1;
    if (k == 0) { L = v3(-s->sunD[0], -s->sunD[1], -s->sunD[2]); lr = s->sunC[0]; lg = s->sunC[1]; lb = s->sunC[2]; }
    else if (k == 1) { L = v3(-s->skyD[0], -s->skyD[1], -s->skyD[2]); lr = s->skyC[0]; lg = s->skyC[1]; lb = s->skyC[2]; }
    else {
      const uniform float *uniform q = &s->lights[(k - 2) * 8];
      V3 d = v3(q[0] - P.x, q[1] - P.y, q[2] - P.z); float d2 = dt(d, d); float rr = q[3];
      float w = sat(1 - (d2 * d2) / (rr * rr * rr * rr)); at = w * w / (d2 + 0.06f); L = nrm(d); lr = q[4]; lg = q[5]; lb = q[6];
    }
    float nl = dt(N, L); float wrap = 0.12f; float df = sat((nl + wrap) / (1 + wrap));
    if (df <= 0 || at <= 0) continue;
    if (k == 0 && lr + lg + lb > 0) at = pcf(s->sh0, s->shN, s->shM0, Pn.x, Pn.y, Pn.z, s->shSoft0, bias, rot);
    if (k == 1 && lr + lg + lb > 0) at = pcf(s->sh1, s->shN, s->shM1, Pn.x, Pn.y, Pn.z, s->shSoft1, bias * 1.5f, rot);
    if (k > 1) at *= mixf(ao, 1.0f, 0.35f);
    if (at <= 0) continue;
    dr += lr * at * df; dg += lg * at * df; db += lb * at * df;
    if (nl > 0) {
      V3 Hh = nrm(v3(L.x + V.x, L.y + V.y, L.z + V.z)); float nh = sat(dt(N, Hh)), vh = sat(dt(V, Hh));
      float q = nh * nh * (a2 - 1) + 1; float D = a2 / ((float)PI * q * q); float kk = (ro + 1) * (ro + 1) * 0.125f;
      float vis = 0.25f / ((nl * (1 - kk) + kk) * (nv * (1 - kk) + kk)); float fr = spow(1 - vh, 5.0f);
      float sv = min(D * vis, 60.0f) * nl * at * PI * 0.32f;
      sr += lr * sv * (f0r + (1 - f0r) * fr); sg += lg * sv * (f0g + (1 - f0g) * fr); sb += lb * sv * (f0b + (1 - f0b) * fr);
      if (coat > 0) { float ca = 0.012f; float cq = nh * nh * (ca - 1) + 1; float cs = min(ca / ((float)PI * cq * cq), 40.0f) * nl * at * coat * 0.045f; sr += lr * cs; sg += lg * cs; sb += lb * cs; }
    }
  }
  V3 gi = gilook(s, v3(P.x + N.x * s->gcell * 0.5f, P.y + N.y * s->gcell * 0.5f, P.z + N.z * s->gcell * 0.5f), N);
  dr += gi.x * ao; dg += gi.y * ao; db += gi.z * ao;
  // reflections: environment dimmed by local GI so interiors do not reflect sky
  V3 Rf = v3(2 * dt(N, V) * N.x - V.x, 2 * dt(N, V) * N.y - V.y, 2 * dt(N, V) * N.z - V.z);
  V3 ge = gilook(s, v3(P.x + Rf.x * s->gcell, P.y + Rf.y * s->gcell, P.z + Rf.z * s->gcell), Rf);
  V3 ev = env(s, Rf); float sky = sat(s->fogD < 0 ? 0.12f : 0.75f);
  float ex = mixf(ge.x, ev.x, sky * (1 - ro)), ey = mixf(ge.y, ev.y, sky * (1 - ro)), ez = mixf(ge.z, ev.z, sky * (1 - ro));
  float fz = spow(1 - nv, 5.0f) * (1 - ro * 0.75f);
  float so = ao * ao;
  sr += ex * so * (f0r + (1 - f0r) * fz * sp); sg += ey * so * (f0g + (1 - f0g) * fz * sp); sb += ez * so * (f0b + (1 - f0b) * fz * sp);
  if (coat > 0) { float cf = coat * (0.03f + 0.5f * spow(1 - nv, 5.0f)) * so; sr += ex * cf; sg += ey * cf; sb += ez * cf; }
  #pragma ignore warning(perf)
  float knd = s->mat[m + 13]; float kd = select(knd == 1, 0.0f, 1 - me); // clear glass has no diffuse
  R = cr * dr * kd + sr + er; G = cg * dg * kd + sg + eg; B = cb * db * kd + sb + eb; A = al;
  if (mirr > 0 && s->mirOn && N.y > 0.5f && abs(P.y - s->mirY) < 0.03f) {
    float wx = clamp(mx + N.x * 0.05f * s->W, 0.0f, s->W - 1.0f), wy = clamp(my + N.z * 0.05f * s->H, 0.0f, s->H - 1.0f);
    float rr = 0, rg = 0, rb = 0; float spread = ro * 26.0f * s->H / 1280.0f;
    for (uniform int k = 0; k < 8; k++) {
      float q = sqrt((k + 0.5f) / 8) * spread, an = k * 2.399963f + rot;
      int i = clamp((int)(wx + 0.5f * q * cos(an)), 0, s->W - 1), j = clamp((int)(wy + 1.6f * q * sin(an)), 0, s->H - 1);
      #pragma ignore warning(perf)
      rr += s->mir[(j * s->W + i) * 3];
      #pragma ignore warning(perf)
      rg += s->mir[(j * s->W + i) * 3 + 1];
      #pragma ignore warning(perf)
      rb += s->mir[(j * s->W + i) * 3 + 2];
    }
    float k = mirr * (pat == 5 ? mixf(0.3f, 1.0f, wet) : 1.0f) * (0.18f + 0.82f * spow(1 - nv, 3.0f)); k = sat(k);
    R = mixf(R, rr / 8, k); G = mixf(G, rg / 8, k); B = mixf(B, rb / 8, k);
  }
  if (s->fogD > 0) { float f = 1 - exp(-max(0.0f, dist - 6) * s->fogD); R = mixf(R, s->fogC[0], f); G = mixf(G, s->fogC[1], f); B = mixf(B, s->fogC[2], f); }
}

static inline void bary(const uniform Scene *uniform s, int t, V3 d, float &b0, float &b1, float &b2, float &dist) {
  int n = t * 9;
  #pragma ignore warning(perf)
  V3 a = v3(s->P[n], s->P[n + 1], s->P[n + 2]);
  #pragma ignore warning(perf)
  V3 e1 = v3(s->P[n + 3] - a.x, s->P[n + 4] - a.y, s->P[n + 5] - a.z);
  #pragma ignore warning(perf)
  V3 e2 = v3(s->P[n + 6] - a.x, s->P[n + 7] - a.y, s->P[n + 8] - a.z);
  V3 q = v3(d.y * e2.z - d.z * e2.y, d.z * e2.x - d.x * e2.z, d.x * e2.y - d.y * e2.x);
  float det = dt(e1, q); float id = 1 / (abs(det) < 1e-12f ? 1e-12f : det);
  V3 tt = v3(s->eye[0] - a.x, s->eye[1] - a.y, s->eye[2] - a.z);
  b1 = clamp(dt(tt, q) * id, 0.0f, 1.0f);
  V3 r = v3(tt.y * e1.z - tt.z * e1.y, tt.z * e1.x - tt.x * e1.z, tt.x * e1.y - tt.y * e1.x);
  b2 = clamp(dt(d, r) * id, 0.0f, 1.0f); b0 = 1 - b1 - b2; dist = dt(e2, r) * id;
}
static inline V3 raydir(const uniform Scene *uniform s, float px, float py) {
  float sx = (px / s->W * 2 - 1) / s->fx, sy = (1 - py / s->H * 2) / s->fy;
  return v3(s->F[0] + sx * s->R[0] + sy * s->U[0], s->F[1] + sx * s->R[1] + sy * s->U[1], s->F[2] + sx * s->R[2] + sy * s->U[2]);
}

// screen space ambient occlusion from the 1/w buffer, half resolution then bilateral in shade
export void ssao(uniform int W, uniform int H, const uniform float zb[], uniform float fpx, uniform float radius, uniform float out[]) {
  uniform int w = W / 2, h = H / 2;
  foreach (y = 0 ... h, x = 0 ... w) {
    int c = (y * 2) * W + x * 2;
    #pragma ignore warning(perf)
    float iz = zb[c]; float o = 0;
    if (iz > 0) {
      float z = 1 / iz; float rp = clamp(radius * fpx * iz, 3.0f, 90.0f * H / 1280.0f);
      // local depth slope removes self occlusion on tilted planes
      #pragma ignore warning(perf)
      float zl = zb[(y * 2) * W + max(x * 2 - 2, 0)], zr = zb[(y * 2) * W + min(x * 2 + 2, W - 1)], zu = zb[max(y * 2 - 2, 0) * W + x * 2], zd = zb[min(y * 2 + 2, H - 1) * W + x * 2];
      float gx = abs(zr - iz) < abs(iz - zl) ? (zr - iz) : (iz - zl), gy = abs(zd - iz) < abs(iz - zu) ? (zd - iz) : (iz - zu);
      float rot = hash3(x & 3, y & 3, 1) * 6.283f;
      for (uniform int k = 0; k < 14; k++) {
        float r = sqrt((k + 0.7f) / 14) * rp, a = k * 2.399963f + rot; float dx = r * cos(a), dy = r * sin(a);
        int i = clamp((int)(x * 2 + dx), 0, W - 1), j = clamp((int)(y * 2 + dy), 0, H - 1);
        #pragma ignore warning(perf)
        float q = zb[j * W + i]; float plane = iz + (gx * (i - x * 2) + gy * (j - y * 2)) * 0.5f;
        if (q > 0 && plane > 0) { float dz = 1 / plane - 1 / q; o += sstep(0.01f, 0.06f, dz) * (1 - sstep(radius, radius * 2.5f, dz)); }
      }
    }
    out[y * w + x] = o / 14;
  }
}

export void shade(const uniform Scene *uniform s, const uniform float zb[], const uniform int ib[], const uniform float ao[],
                  uniform float col[], uniform float dep[]) {
  uniform int W = s->W, H = s->H; uniform int w2 = W / 2, h2 = H / 2;
  foreach_tiled (y = 0 ... H, x = 0 ... W) {
    int c = y * W + x; V3 d = raydir(s, x + 0.5f, y + 0.5f); float r, g, b, a = 1;
    #pragma ignore warning(perf)
    int t = ib[c]; float D = 1e4f;
    if (t < 0) {
      V3 e = env(s, nrm(d)); r = e.x; g = e.y; b = e.z;
    } else {
      float b0, b1, b2, k; bary(s, t, d, b0, b1, b2, k); D = k;
      V3 P = v3(s->eye[0] + d.x * k, s->eye[1] + d.y * k, s->eye[2] + d.z * k); V3 V = nrm(v3(-d.x, -d.y, -d.z));
      float o = 0, ws = 1e-4f;
      if (s->reflectPass == 0) {
        for (uniform int j = -2; j < 2; j++) for (uniform int i = -2; i < 2; i++) {
          int xi = clamp(x / 2 + i, 0, w2 - 1), yi = clamp(y / 2 + j, 0, h2 - 1);
          #pragma ignore warning(perf)
          float zz = zb[(yi * 2) * W + xi * 2]; float q = zz > 0 ? exp(-abs(1 / zz - k) * 18) : 0;
          #pragma ignore warning(perf)
          o += q * ao[yi * w2 + xi]; ws += q;
        }
      }
      float aov = 1 - 0.95f * sat(o / ws * 1.25f); V3 nn;
      shadept(s, t, P, V, b0, b1, b2, k, aov, x, y, hash3(x, y, 3) * 6.283f, r, g, b, a, nn);
    }
    #pragma ignore warning(perf)
    col[c * 3] = r;
    #pragma ignore warning(perf)
    col[c * 3 + 1] = g;
    #pragma ignore warning(perf)
    col[c * 3 + 2] = b;
    #pragma ignore warning(perf)
    dep[c] = D;
  }
}

// Transparent triangles, back to front order given by ord[]. kind 1 glass, 2 glow volume, 3 card, 4 additive
export void transparent(const uniform Scene *uniform s, uniform int n, const uniform int ord[], const uniform float M[],
                        const uniform float zb[], const uniform float bg[], uniform float col[]) {
  uniform int W = s->W, H = s->H;
  for (uniform int q = 0; q < n; q++) {
    uniform int t = ord[q]; const uniform float *uniform p = &s->P[t * 9];
    uniform float x[3], y[3], w[3]; uniform bool ok = true;
    for (uniform int k = 0; k < 3; k++) {
      uniform float a = p[k * 3], b = p[k * 3 + 1], c = p[k * 3 + 2]; w[k] = M[12] * a + M[13] * b + M[14] * c + M[15];
      if (w[k] < 0.03f) ok = false;
      x[k] = ((M[0] * a + M[1] * b + M[2] * c + M[3]) / w[k] * 0.5f + 0.5f) * W; y[k] = (0.5f - (M[4] * a + M[5] * b + M[6] * c + M[7]) / w[k] * 0.5f) * H;
    }
    if (!ok) continue;
    uniform float area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (area == 0) continue;
    uniform float ia = 1 / area; uniform int mm = s->M[t] * MS; uniform int kind = (uniform int)s->mat[mm + 13];
    uniform int xa = max(0, (uniform int)floor(min(x[0], min(x[1], x[2])) - 0.5f)), xb = min(W - 1, (uniform int)ceil(max(x[0], max(x[1], x[2])) - 0.5f));
    uniform int ya = max(0, (uniform int)floor(min(y[0], min(y[1], y[2])) - 0.5f)), yb = min(H - 1, (uniform int)ceil(max(y[0], max(y[1], y[2])) - 0.5f));
    for (uniform int j = ya; j <= yb; j++) foreach (i = xa ... xb + 1) {
      float dx = i + 0.5f - x[0], dy = j + 0.5f - y[0];
      float b1 = (dx * (y[2] - y[0]) - dy * (x[2] - x[0])) * ia, b2 = (dy * (x[1] - x[0]) - dx * (y[1] - y[0])) * ia; float b0 = 1 - b1 - b2;
      if (b0 >= 0 && b1 >= 0 && b2 >= 0) {
        float iz = b0 / w[0] + b1 / w[1] + b2 / w[2]; int c = j * W + i;
        if (iz > zb[c]) {
          V3 d = raydir(s, i + 0.5f, j + 0.5f); float q0, q1, q2, k; bary(s, t, d, q0, q1, q2, k);
          V3 P = v3(s->eye[0] + d.x * k, s->eye[1] + d.y * k, s->eye[2] + d.z * k); V3 V = nrm(v3(-d.x, -d.y, -d.z));
          float r, g, b, a; V3 N; shadept(s, t, P, V, q0, q1, q2, k, 1, i, j, 0, r, g, b, a, N);
          float nv = sat(abs(dt(N, V)));
          #pragma ignore warning(perf)
          float br = col[c * 3], bgc = col[c * 3 + 1], bb = col[c * 3 + 2];
          if (kind == 1) {
            float fr = 0.06f + 1.3f * spow(1 - nv, 2.4f);
            float ox = dt(N, v3(s->R[0], s->R[1], s->R[2])), oy = dt(N, v3(s->U[0], s->U[1], s->U[2])); float sc = 0.035f * s->fy * H / max(k, 0.3f) * spow(1 - nv, 1.5f) * s->mat[mm + 14]; // alpha 0 = thin lens, no bending
            int u = clamp((int)(i - ox * sc), 0, W - 1), v = clamp((int)(j + oy * sc), 0, H - 1);
            #pragma ignore warning(perf)
            float tr = mixf(br, bg[(v * W + u) * 3], 0.35f), tg = mixf(bgc, bg[(v * W + u) * 3 + 1], 0.35f), tb = mixf(bb, bg[(v * W + u) * 3 + 2], 0.35f);
            float tint = 1 - 0.42f * spow(1 - nv, 2.2f); uniform float *uniform mc = (uniform float *uniform)&s->mat[mm];
            r = tr * tint * mc[0] + r * fr; g = tg * tint * mc[1] + g * fr; b = tb * tint * mc[2] + b * fr;
          } else if (kind == 2) { // glow volume: denser through the middle
            float th = nv * nv; uniform float *uniform mc = (uniform float *uniform)&s->mat[mm]; float sw = 0.7f + 0.6f * fbm(P.x * 7, P.y * 7 - mc[10], P.z * 7);
            float e = th * a * sw; r = br * (1 - 0.35f * e) + mc[6] * e; g = bgc * (1 - 0.35f * e) + mc[7] * e; b = bb * (1 - 0.35f * e) + mc[8] * e;
          } else if (kind == 4) { uniform float *uniform mc = (uniform float *uniform)&s->mat[mm]; r = br + mc[6] * a; g = bgc + mc[7] * a; b = bb + mc[8] * a; }
          else { float aa = sat(a); r = mixf(br, r, aa); g = mixf(bgc, g, aa); b = mixf(bb, b, aa); }
          #pragma ignore warning(perf)
          col[c * 3] = r;
          #pragma ignore warning(perf)
          col[c * 3 + 1] = g;
          #pragma ignore warning(perf)
          col[c * 3 + 2] = b;
        }
      }
    }
  }
}

// ---------------------------------------------------------------- post
// Drop NaN/Inf/negative pixels BEFORE bloom. Returns the number repaired.
export uniform int nanguard(uniform int n, uniform float c[]) {
  int bad = 0;
  foreach (i = 0 ... n) {
    float v = c[i]; int bits = intbits(v) & 0x7f800000;
    if (bits == 0x7f800000) { c[i] = 0; bad++; } else c[i] = clamp(v, 0.0f, 60.0f);
  }
  return reduce_add(bad);
}

export void downsample(uniform int W, uniform int H, uniform int f, const uniform float a[], uniform float o[]) {
  uniform int w = W / f, h = H / f; uniform float k = 1.0f / (f * f);
  for (uniform int y = 0; y < h; y++) foreach (x = 0 ... w) {
    float r = 0, g = 0, b = 0;
    for (uniform int j = 0; j < f; j++) for (uniform int i = 0; i < f; i++) {
      int c = ((y * f + j) * W + x * f + i) * 3;
      // tone-weighted resolve keeps bright edges from aliasing
      #pragma ignore warning(perf)
      float R = a[c], G = a[c + 1], B = a[c + 2]; float q = 1 / (1 + max(R, max(G, B)));
      r += R * q; g += G * q; b += B * q;
    }
    r *= k; g *= k; b *= k; float q = 1 / max(1 - max(r, max(g, b)), 0.01f); int c = (y * w + x) * 3;
    #pragma ignore warning(perf)
    o[c] = r * q;
    #pragma ignore warning(perf)
    o[c + 1] = g * q;
    #pragma ignore warning(perf)
    o[c + 2] = b * q;
  }
}

// camera motion blur by depth reprojection: Mp maps world to the previous half-frame clip space
export void mblur(const uniform Scene *uniform s, uniform int W, uniform int H, const uniform float Mp[], const uniform float dep[], const uniform float a[], uniform float o[]) {
  for (uniform int y = 0; y < H; y++) foreach (x = 0 ... W) {
    V3 d = raydir(s, (x + 0.5f) * s->W / W, (y + 0.5f) * s->H / H); float k = dep[y * W + x];
    float X = s->eye[0] + d.x * k, Y = s->eye[1] + d.y * k, Z = s->eye[2] + d.z * k; float w = Mp[12] * X + Mp[13] * Y + Mp[14] * Z + Mp[15];
    float px = ((Mp[0] * X + Mp[1] * Y + Mp[2] * Z + Mp[3]) / w * 0.5f + 0.5f) * W, py = (0.5f - (Mp[4] * X + Mp[5] * Y + Mp[6] * Z + Mp[7]) / w * 0.5f) * H;
    float vx = px - x - 0.5f, vy = py - y - 0.5f; if (w <= 0.01f) { vx = 0; vy = 0; } float r = 0, g = 0, b = 0;
    for (uniform int q = 0; q < 9; q++) {
      uniform float f = (q - 4) / 8.0f; int i = clamp((int)(x + 0.5f + vx * f), 0, W - 1), j = clamp((int)(y + 0.5f + vy * f), 0, H - 1);
      #pragma ignore warning(perf)
      r += a[(j * W + i) * 3];
      #pragma ignore warning(perf)
      g += a[(j * W + i) * 3 + 1];
      #pragma ignore warning(perf)
      b += a[(j * W + i) * 3 + 2];
    }
    int c = (y * W + x) * 3;
    #pragma ignore warning(perf)
    o[c] = r / 9;
    #pragma ignore warning(perf)
    o[c + 1] = g / 9;
    #pragma ignore warning(perf)
    o[c + 2] = b / 9;
  }
}

// circle of confusion gather, 110 golden-angle taps with polygonal-soft bright weighting. coc in pixels (signed)
export void dof(uniform int W, uniform int H, const uniform float a[], const uniform float coc[], uniform float maxr, uniform float o[]) {
  for (uniform int y = 0; y < H; y++) foreach (x = 0 ... W) {
    float cc = coc[y * W + x]; float r = 0, g = 0, b = 0, ws = 0, mc = 0;
    float rot = hash3(x, y, 11) * 0.5f;
    for (uniform int k = 0; k < 110; k++) {
      uniform float q = sqrt((k + 0.5f) / 110.0f) * maxr; uniform float an = k * 2.399963f; float cs = cos(an + rot), sn = sin(an + rot);
      int i = clamp((int)(x + 0.5f + q * cs), 0, W - 1), j = clamp((int)(y + 0.5f + q * sn), 0, H - 1); int t = j * W + i;
      #pragma ignore warning(perf)
      float sc = coc[t]; float rr = abs(sc); if (sc > cc) rr = min(rr, abs(cc) * 1.5f + 0.5f);
      float w = sat(rr - q + 1.0f);
      #pragma ignore warning(perf)
      float R = a[t * 3], G = a[t * 3 + 1], B = a[t * 3 + 2];
      w *= 1 + 1.2f * sat(max(R, max(G, B)) - 0.8f) ; w /= (1 + rr * rr * 0.02f);
      r += R * w; g += G * w; b += B * w; ws += w; mc += select(sc < 0, sat(rr * 0.6f), 0.0f) * sat(rr - q + 1);
    }
    int c = (y * W + x); ws = max(ws, 1e-4f);
    #pragma ignore warning(perf)
    o[c * 4] = r / ws;
    #pragma ignore warning(perf)
    o[c * 4 + 1] = g / ws;
    #pragma ignore warning(perf)
    o[c * 4 + 2] = b / ws;
    #pragma ignore warning(perf)
    o[c * 4 + 3] = sat(mc / 26.0f);
  }
}

static inline float lum(float r, float g, float b) { return 0.299f * r + 0.587f * g + 0.114f * b; }
#pragma ignore warning(perf)
static inline float gl(const uniform float *uniform a, int c) { return lum(a[c * 3], a[c * 3 + 1], a[c * 3 + 2]); }
export void fxaa(uniform int W, uniform int H, const uniform float a[], uniform float o[]) {
  for (uniform int y = 0; y < H; y++) foreach (x = 0 ... W) {
    int c = y * W + x, xl = max(x - 1, 0), xr = min(x + 1, W - 1); uniform int yu = max(y - 1, 0), yd = min(y + 1, H - 1);
    float nw = gl(a, yu * W + xl), ne = gl(a, yu * W + xr), sw = gl(a, yd * W + xl), se = gl(a, yd * W + xr), m = gl(a, c);
    float mn = min(m, min(min(nw, ne), min(sw, se))), mxv = max(m, max(max(nw, ne), max(sw, se)));
    #pragma ignore warning(perf)
    float r = a[c * 3], g = a[c * 3 + 1], b = a[c * 3 + 2];
    if (mxv - mn > max(0.03f, mxv * 0.10f)) {
      float dx = -((nw + ne) - (sw + se)), dy = (nw + sw) - (ne + se); float rd = max((nw + ne + sw + se) * 0.03125f, 0.0078f);
      float k = 1 / (min(abs(dx), abs(dy)) + rd); dx = clamp(dx * k, -6.0f, 6.0f); dy = clamp(dy * k, -6.0f, 6.0f); r = 0; g = 0; b = 0;
      for (uniform int q = 0; q < 4; q++) {
        uniform float f = q == 0 ? -0.5f : (q == 1 ? -0.1667f : (q == 2 ? 0.1667f : 0.5f)); float fx = clamp(x + dx * f, 0.0f, W - 1.001f), fy = clamp(y + dy * f, 0.0f, H - 1.001f);
        int ix = (int)fx, iy = (int)fy; float u = fx - ix, v = fy - iy; int p = (iy * W + ix) * 3; int p2 = p + W * 3;
        #pragma ignore warning(perf)
        r += (a[p] * (1 - u) + a[p + 3] * u) * (1 - v) + (a[p2] * (1 - u) + a[p2 + 3] * u) * v;
        #pragma ignore warning(perf)
        g += (a[p + 1] * (1 - u) + a[p + 4] * u) * (1 - v) + (a[p2 + 1] * (1 - u) + a[p2 + 4] * u) * v;
        #pragma ignore warning(perf)
        b += (a[p + 2] * (1 - u) + a[p + 5] * u) * (1 - v) + (a[p2 + 2] * (1 - u) + a[p2 + 5] * u) * v;
      }
      r *= 0.25f; g *= 0.25f; b *= 0.25f;
    }
    #pragma ignore warning(perf)
    o[c * 3] = r;
    #pragma ignore warning(perf)
    o[c * 3 + 1] = g;
    #pragma ignore warning(perf)
    o[c * 3 + 2] = b;
  }
}

static inline float filmic(float x) { // soft toe, long shoulder
  x = max(x, 0.0f); return sat((x * (2.35f * x + 0.05f)) / (x * (2.25f * x + 0.62f) + 0.14f));
}
static inline float s709(float x) { return x < 0.0031308f ? 12.92f * x : 1.055f * spow(x, 0.41667f) - 0.055f; }
// final grade: chromatic aberration, vignette, bloom add, tone curve, grain -> display referred float
export void grade(uniform int W, uniform int H, const uniform float a[], const uniform float bl[], uniform float bloom, uniform float expo,
                  uniform float ca, uniform float grain, uniform float vig, uniform float satu, uniform int seed, uniform float o[]) {
  for (uniform int y = 0; y < H; y++) foreach (x = 0 ... W) {
    float u = (x + 0.5f) / W - 0.5f, v = (y + 0.5f) / H - 0.5f; float r2 = u * u + v * v; float ch[3]; int c = (y * W + x) * 3;
    for (uniform int k = 0; k < 3; k++) {
      uniform float sc = (k - 1) * ca; float fx = clamp(x + u * W * sc * r2 * 2, 0.0f, W - 1.001f), fy = clamp(y + v * H * sc * r2 * 2, 0.0f, H - 1.001f); int ix = (int)fx, iy = (int)fy; float p = fx - ix, q = fy - iy; int b = (iy * W + ix) * 3 + k;
      #pragma ignore warning(perf)
      float t = (a[b] * (1 - p) + a[b + 3] * p) * (1 - q) + (a[b + W * 3] * (1 - p) + a[b + W * 3 + 3] * p) * q;
      #pragma ignore warning(perf)
      ch[k] = (t * (1 - bloom * 0.25f) + bl[c + k] * bloom) * expo * (1 - vig * r2);
    }
    float l = lum(ch[0], ch[1], ch[2]); float gn = (hash3(x, y, seed) + hash3(x, y, seed + 77) - 1) * grain;
    for (uniform int k = 0; k < 3; k++) {
      float t = s709(filmic(max(l + (ch[k] - l) * satu, 0.0f)));
      #pragma ignore warning(perf)
      o[c + k] = sat(t + gn * (0.35f + 0.65f * (1 - t)));
    }
  }
}
export uniform int width() { return programCount; }
