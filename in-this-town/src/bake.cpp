// Multi-bounce GI baker. Engine format: original creator on X @Nullholt (CC-BY-4.0).
// Traces `rays` paths x `bounces` from every probe of a regular grid into an ambient cube.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <thread>
#include <vector>
struct V { float x, y, z; V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; } V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(float s) const { return {x * s, y * s, z * s}; } V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; } };
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V nrm(V a) { return a * (1 / std::sqrt(std::max(dot(a, a), 1e-20f))); }
struct Node { float lo[3], hi[3]; int a, n; };           // n>0 leaf, else children a, a+1
struct Tri { V p, e1, e2, n; int id; float c[3]; };
struct Rng { uint32_t s; float f() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s & 0xffffff) / 16777216.f; } };

static std::vector<Tri> T; static std::vector<Node> B;
static void build(int ni, int a, int b) {
  Node nd; for (int k = 0; k < 3; k++) { nd.lo[k] = 1e9; nd.hi[k] = -1e9; } float cl[3] = {1e9, 1e9, 1e9}, ch[3] = {-1e9, -1e9, -1e9};
  auto ax = [](V v, int k) { return k == 0 ? v.x : k == 1 ? v.y : v.z; };
  for (int i = a; i < b; i++) for (int k = 0; k < 3; k++) {
    float q[3] = {ax(T[i].p, k), ax(T[i].p + T[i].e1, k), ax(T[i].p + T[i].e2, k)}; float c = (q[0] + q[1] + q[2]) / 3;
    for (float v : q) { nd.lo[k] = std::min(nd.lo[k], v); nd.hi[k] = std::max(nd.hi[k], v); } cl[k] = std::min(cl[k], c); ch[k] = std::max(ch[k], c);
  }
  if (b - a <= 4) { nd.a = a; nd.n = b - a; B[ni] = nd; return; }
  int k = 0; for (int j = 1; j < 3; j++) if (ch[j] - cl[j] > ch[k] - cl[k]) k = j;
  int m = (a + b) / 2;
  std::nth_element(T.begin() + a, T.begin() + m, T.begin() + b, [&](const Tri &x, const Tri &y) { return x.c[k] < y.c[k]; });
  int c = B.size(); B.resize(c + 2); nd.a = c; nd.n = 0; B[ni] = nd; build(c, a, m); build(c + 1, m, b);
}
static int hit(V o, V d, float &tm, bool any) {
  float id[3] = {1 / (std::fabs(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (std::fabs(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (std::fabs(d.z) < 1e-9f ? 1e-9f : d.z)}; float oo[3] = {o.x, o.y, o.z};
  int st[64], sp = 0, best = -1; st[sp++] = 0;
  while (sp) {
    const Node &n = B[st[--sp]]; float t0 = 1e-4f, t1 = tm;
    for (int k = 0; k < 3; k++) { float a = (n.lo[k] - oo[k]) * id[k], b = (n.hi[k] - oo[k]) * id[k]; if (a > b) std::swap(a, b); t0 = std::max(t0, a); t1 = std::min(t1, b); }
    if (t0 > t1) continue;
    if (n.n == 0) { st[sp++] = n.a; st[sp++] = n.a + 1; continue; }
    for (int i = n.a; i < n.a + n.n; i++) {
      const Tri &t = T[i]; V q = cross(d, t.e2); float det = dot(t.e1, q); if (std::fabs(det) < 1e-12f) continue; float iv = 1 / det; V s = o - t.p; float u = dot(s, q) * iv; if (u < 0 || u > 1) continue;
      V r = cross(s, t.e1); float v = dot(d, r) * iv; if (v < 0 || u + v > 1) continue; float w = dot(t.e2, r) * iv; if (w > 1e-3f && w < tm) { tm = w; best = i; if (any) return i; }
    }
  }
  return best;
}
// tri: n*9 pos; alb,emi: n*3; env: zen,hor,gnd,sunD,sunC,skyD,skyC (21 floats); lights nl*8; out g*19
extern "C" int bake(int n, const float *p, const float *alb, const float *emi, const float *env, int nl, const float *lt,
                    const int *g, const float *gmin, float cell, int rays, int bounces, int threads, float *out) {
  T.clear(); B.clear();
  for (int i = 0; i < n; i++) { const float *q = p + i * 9; V a{q[0], q[1], q[2]}, b{q[3], q[4], q[5]}, c{q[6], q[7], q[8]}; Tri t{a, b - a, c - a, {}, i, {}}; V nn = cross(t.e1, t.e2); if (dot(nn, nn) < 1e-16f) continue; t.n = nrm(nn); t.c[0] = a.x + b.x + c.x; t.c[1] = a.y + b.y + c.y; t.c[2] = a.z + b.z + c.z; T.push_back(t); }
  if (T.empty()) return 1; B.reserve(T.size() * 2 + 4); B.resize(1); build(0, 0, T.size());
  auto E = [&](int k) { return V{env[k * 3], env[k * 3 + 1], env[k * 3 + 2]}; }; V zen = E(0), hor = E(1), gnd = E(2), sd = nrm(E(3)), sc = E(4), kd = nrm(E(5)), kc = E(6);
  auto sky = [&](V d) { if (d.y >= 0) { float a = std::pow(d.y, .55f); return hor * (1 - a) + zen * a; } float a = std::pow(-d.y, .4f); return hor * (1 - a) + gnd * a; };
  int N = g[0] * g[1] * g[2]; std::atomic<int> nx{0};
  auto work = [&] { for (int i; (i = nx++) < N;) {
    int X = i % g[0], Y = (i / g[0]) % g[1], Z = i / (g[0] * g[1]); V o{gmin[0] + X * cell, gmin[1] + Y * cell, gmin[2] + Z * cell}; Rng r{(uint32_t)i * 2654435761u + 12345u}; float ac[6][3] = {}, wt[6] = {}; int near = 0;
    for (int k = 0; k < rays; k++) {
      float h = 1 - 2 * (k + r.f()) / rays, a = k * 2.399963f + r.f() * .3f, q = std::sqrt(std::max(0.f, 1 - h * h)); V d{q * std::cos(a), h, q * std::sin(a)}, d0 = d; V th{1, 1, 1}, L{0, 0, 0}; V pos = o;
      for (int b = 0; b <= bounces; b++) {
        float t = 1e4f; int id = hit(pos, d, t, false); if (id < 0) { V s = sky(d); L = L + th * s; break; }
        if (b == 0 && t < cell * .12f) near++;
        V nn = T[id].n; if (dot(nn, d) > 0) nn = nn * -1; int m = T[id].id; V al{alb[m * 3], alb[m * 3 + 1], alb[m * 3 + 2]}; V hp = pos + d * t + nn * 2e-3f;
        L = L + th * V{emi[m * 3], emi[m * 3 + 1], emi[m * 3 + 2]}; if (b == bounces) break; V dl{0, 0, 0};
        for (int q2 = 0; q2 < 2; q2++) { V ld = (q2 ? kd : sd) * -1, c = q2 ? kc : sc; float c0 = dot(nn, ld); if (c0 > 0 && c.x + c.y + c.z > 0) { float tt = 1e4f; if (hit(hp, ld, tt, true) < 0) dl = dl + c * c0; } }
        for (int j = 0; j < nl; j++) { const float *q2 = lt + j * 8; V v{q2[0] - hp.x, q2[1] - hp.y, q2[2] - hp.z}; float d2 = dot(v, v), R = q2[3]; if (d2 > R * R) continue; float dd = std::sqrt(d2); V ld = v * (1 / dd); float c0 = dot(nn, ld); if (c0 <= 0) continue; float tt = dd - .12f; if (tt > 0 && hit(hp, ld, tt, true) >= 0) continue; float w = 1 - d2 * d2 / (R * R * R * R); dl = dl + V{q2[4], q2[5], q2[6]} * (c0 * w * w / (d2 + .06f)); }
        L = L + th * al * dl; th = th * al;
        float z = r.f(), f = r.f() * 6.2831853f, s = std::sqrt(z); V u = std::fabs(nn.y) < .9f ? nrm(cross({0, 1, 0}, nn)) : V{1, 0, 0}, w = cross(nn, u); d = nrm(u * (s * std::cos(f)) + w * (s * std::sin(f)) + nn * std::sqrt(1 - z)); pos = hp;
      }
      L = {std::min(L.x, 12.f), std::min(L.y, 12.f), std::min(L.z, 12.f)}; float c[6] = {d0.x, -d0.x, d0.y, -d0.y, d0.z, -d0.z};
      for (int f = 0; f < 6; f++) if (c[f] > 0) { ac[f][0] += L.x * c[f]; ac[f][1] += L.y * c[f]; ac[f][2] += L.z * c[f]; wt[f] += c[f]; }
    }
    float *q = out + i * 19; for (int f = 0; f < 6; f++) for (int c = 0; c < 3; c++) q[f * 3 + c] = ac[f][c] / std::max(wt[f], 1e-4f); q[18] = near > rays / 4 ? 0.f : 1.f;
  } };
  std::vector<std::thread> th; for (int i = 0; i < threads; i++) th.emplace_back(work); for (auto &t : th) t.join(); return 0;
}
