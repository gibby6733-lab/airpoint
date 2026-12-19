import { THREE, RoundedBoxGeometry, mergeGeometries, D2R, S, makeMaterials, rrShape, discShape, ext, slabU, cylZ, cylY, lathe, hexBolt, socketBolt, sector, gearShape, bake, Merger, mesh, smooth } from './lib.js';
import { ENGINE as E, CRANK_PIN_ANGLES, CYLINDERS, U, VALVE_LAYOUT } from './config/dimensions.js';
import { cylinderState, bankAxis, psi, fireTdc, valveLift, lobeRadius, CAM } from './sim/kinematics.js';

const ZC = (k) => (1.5 - k) * E.cylinderPitch;     // cylinder k (0 = front) centre along crank
const MAIN_Z = [210, 105, 0, -105, -210];
const PIN_Z = [0, 1, 2, 3].map(ZC);
const ZCHAIN = 258, ZGEAR = 246, FRONT = 241, REAR = -241;
const BANK_OFF = { A: 13, B: -13 };
const MIR = { A: 1, B: -1 };

export function buildEngine() {
  const mats = makeMaterials();
  const root = new THREE.Group(); root.name = 'engine'; // millimetre space
  const planes = { A: new THREE.Plane(new THREE.Vector3(-S, -S, 0), 0), B: new THREE.Plane(new THREE.Vector3(S, -S, 0), 0), Z: new THREE.Plane(new THREE.Vector3(0, 0, -1), 0) };
  const matSlab = { A: mats.castCut.clone(), B: mats.castCut.clone() };
  matSlab.A.clippingPlanes = [planes.A]; matSlab.B.clippingPlanes = [planes.B];
  mats.castCutZ.clippingPlanes = [planes.Z];
  const parts = {};            // explodable groups
  const mk = (name, parent = root) => { const g = new THREE.Group(); g.name = name; parent.add(g); return g; };

  // ------------------------------------------------------------------ crankcase shell
  parts.block = mk('block'); parts.lower = mk('lower');
  {
    const L = 462, zc = 0;
    const top = ext(sector(104, 128, 73, 107), L, 2), arcs = ext(sector(104, 128, 163, 377), L, 2);
    mesh(top, mats.castCutZ, parts.block); mesh(arcs, mats.castCutZ, parts.lower);
    // plates: bulkheads + front/rear walls; top halves stay with the block, bottom halves are the caps
    const zs = [...MAIN_Z.map((z) => [z, 8]), [FRONT - 5, 10], [REAR + 5, 10]];
    for (const [z, th] of zs) {
      const up = ext(sector(38, 104, 0, 180), th, 1), dn = ext(sector(38, 104, 180, 360), th, 1);
      const a = mesh(up, mats.castCutZ, parts.block); a.position.z = z; const b = mesh(dn, mats.castCutZ, parts.lower); b.position.z = z;
    }
    for (const z of [FRONT - 5, REAR + 5]) { // outer wall rings, top half only is visible from outside; full rings split the same way
      const up = ext(sector(104, 128, 0, 180), 10, 1.5), dn = ext(sector(104, 128, 180, 360), 10, 1.5);
      const a = mesh(up, mats.castCutZ, parts.block); a.position.z = z; const b = mesh(dn, mats.castCutZ, parts.lower); b.position.z = z;
    }
    // oil pan with gasket
    const pan = new THREE.Shape(); pan.moveTo(-142, 0); pan.lineTo(142, 0); pan.lineTo(124, -64); pan.quadraticCurveTo(116, -70, 100, -70); pan.lineTo(-100, -70); pan.quadraticCurveTo(-116, -70, -124, -64); pan.closePath();
    const pg = ext(pan, 440, 3); const pm = mesh(pg, mats.cast, parts.lower); pm.position.set(0, -126, 0);
    const gk = ext(rrShape(290, 440, 10), 2, 0.4); gk.rotateX(Math.PI / 2); mesh(gk, mats.graphite, parts.lower).position.set(0, -125, 0);
    const fl = ext(rrShape(300, 452, 16), 8, 2); fl.rotateX(Math.PI / 2); mesh(fl, mats.cast, parts.lower).position.set(0, -127, 0);
    const drain = mesh(hexBolt(14, 6, 6, 5), mats.machined, parts.lower); drain.position.set(60, -196, 80); drain.rotation.z = Math.PI;
    const pump = mesh(new RoundedBoxGeometry(90, 70, 50, 6, 4), mats.cast, parts.lower); pump.position.set(0, -108, 190);
    const mg = new Merger(); // pan flange bolts
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) mg.add(mats.machined, hexBolt(10, 6, 4, 3), [sx * 138, -135, -200 + i * 50], [Math.PI, 0, 0]);
    mg.build(parts.lower);
  }

  // ------------------------------------------------------------------ crankshaft
  parts.crankT = mk('crankT'); const crank = mk('crank', parts.crankT);
  const webShape = (alpha) => {
    const pin = new THREE.Vector2(-Math.sin(alpha * D2R), Math.cos(alpha * D2R)).multiplyScalar(E.crankRadius);
    const cwA = Math.atan2(-pin.y, -pin.x), pts = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2, d = new THREE.Vector2(Math.cos(a), Math.sin(a));
      const dc = d.dot(pin), disc = dc * dc - pin.lengthSq() + 38 * 38; let r = 44;
      if (disc > 0) r = Math.max(r, dc + Math.sqrt(disc));
      let da = Math.abs(((a - cwA + Math.PI * 3) % (Math.PI * 2)) - Math.PI); // 0 at counterweight dir
      r = Math.max(r, 44 + 26 * smooth(1 - da / 1.15)); // counterweight tip radius 70 (piston-skirt clearance)
      pts.push(new THREE.Vector2(d.x * r, d.y * r));
    }
    return new THREE.Shape(pts);
  };
  {
    const mg = new Merger();
    for (let k = 0; k < 4; k++) {
      const a = CRANK_PIN_ANGLES[k], pz = PIN_Z[k];
      const pinXY = [-Math.sin(a * D2R) * E.crankRadius, Math.cos(a * D2R) * E.crankRadius];
      mg.add(mats.polished, cylZ(E.rodJournalDia / 2, 58, 40), [pinXY[0], pinXY[1], pz - 29]);
      for (const sgn of [-1, 1]) { const wg = ext(webShape(a), 14, 1.4, 12); mg.add(mats.forged, wg, [0, 0, pz + sgn * 36]); }
    }
    for (const z of MAIN_Z) mg.add(mats.polished, cylZ(E.mainJournalDia / 2, 20, 40), [0, 0, z - 10]);
    mg.add(mats.forged, cylZ(31, 40, 40), [0, 0, 195 - 0]); mg.add(mats.forged, cylZ(28, 66, 40), [0, 0, 232]);
    mg.add(mats.polished, cylZ(24, 10, 24), [0, 0, 290]);
    mg.add(mats.forged, cylZ(31, 24, 40), [0, 0, -232]); mg.add(mats.forged, cylZ(50, 16, 48), [0, 0, -252]);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; mg.add(mats.machined, hexBolt(9, 6, 8, 3), [Math.cos(a) * 36, Math.sin(a) * 36, -236], [-Math.PI / 2, 0, 0]); }
    mg.build(crank);
    // oil drilling marks on journals
    for (const z of MAIN_Z) { const d = mesh(cylY(2, 1, 12), mats.graphite, crank); d.rotation.x = 0; d.position.set(0, 31.2, z); }
  }
  // crank sprocket + pulley (front), flywheel (rear)
  parts.chain = mk('chain'); parts.pulley = mk('pulley'); parts.fly = mk('fly');
  const crankSprocket = mk('crankSprocket', crank);
  {
    const sp = mesh(ext(gearShape(24, 36.49, 5, 28), 8, 0.7), mats.gunmetal, crankSprocket); sp.position.z = ZCHAIN;
    const hub = mesh(cylZ(33, 6, 32), mats.forged, crankSprocket); hub.position.z = ZCHAIN + 4;
    const pl = lathe([[26, 0], [58, 0], [62, 3], [62, 8], [60, 10], [62, 12], [62, 17], [60, 19], [62, 21], [62, 36], [26, 36]], 64); pl.rotateX(Math.PI / 2);
    const pm = mesh(pl, mats.gunmetal, parts.pulley); pm.position.z = 292 - 0; // pulley on the crank nose
    const pb = mesh(hexBolt(34, 10, 4, 12), mats.polished, parts.pulley); pb.rotation.x = Math.PI / 2; pb.position.z = 326;
    // flywheel with ring gear (120 teeth)
    const fw = ext(gearShape(120, 148, 5, 52, [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 3) * 92, Math.sin(i * Math.PI / 3) * 92, 18])), 16, 1.2, 8);
    const fm = mesh(fw, mats.forged, parts.fly); fm.position.z = -262;
    const ring = mesh(ext(discShape(130, 48), 4, 0.5), mats.machined, parts.fly); ring.position.z = -270;
    const bm = new Merger(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; bm.add(mats.polished, hexBolt(9, 6, 0.5, 3), [Math.cos(a) * 70, Math.sin(a) * 70, -270], [-Math.PI / 2, 0, 0]); } bm.build(parts.fly);
  }
  parts.fly.visible = true;

  // ------------------------------------------------------------------ pistons & rods
  const pistonGeo = (() => {
    const R = E.pistonSkirtDia / 2, p = [];
    p.push([0, 31.4], [R - 4, 31.4], [R - 3, 32], [R - 1.5, 32]);
    // ring lands & grooves (two compression, one oil)
    const y1 = 25, y2 = 19.5, y3 = 14;
    p.push([R - 1.5, y1 + 0.2], [R - 4.2, y1 + 0.2], [R - 4.2, y1 - 2], [R - 1, y1 - 2], [R - 1, y2 + 0.2], [R - 4.2, y2 + 0.2], [R - 4.2, y2 - 2], [R - 1, y2 - 2], [R - 1, y3 + 0.4], [R - 4.2, y3 + 0.4], [R - 4.2, y3 - 3.5], [R, y3 - 3.5]);
    p.push([R, -30], [R - 5, -30], [R - 5, 6], [0, 11]);
    return lathe(p, 56);
  })();
  const ringGeo = mergeGeometries([[25, 0], [19.5, 0], [14, 0]].map(([y]) => { const g = new THREE.TorusGeometry(E.pistonSkirtDia / 2 - 2.4, 0.85, 8, 56); g.rotateX(Math.PI / 2); g.translate(0, y - 1, 0); return g; }));
  const pinGeo = (() => { const g = mergeGeometries([cylZ(11, 74, 24, -37)]); return g; })();
  const bossGeo = (() => { const a = cylZ(15, 20, 20, -35), b = cylZ(15, 20, 20, 15); return mergeGeometries([a, b]); })();
  const clipGeo = (() => { const a = cylZ(11.6, 1.6, 20, -38.6), b = cylZ(11.6, 1.6, 20, 37); return mergeGeometries([a, b]); })();
  const rodGeo = (() => {
    const Lr = E.rodLength, parts_ = [];
    const big = discShape(34, 28), small = discShape(17, 12.3);
    parts_.push(ext(big, 22, 1.5)); const sm = ext(small, 22, 1.2); sm.translate(0, Lr, 0); parts_.push(sm);
    const web = new THREE.Shape(); web.moveTo(-17, 30); web.lineTo(17, 30); web.lineTo(10, Lr - 14); web.lineTo(-10, Lr - 14); web.closePath(); parts_.push(ext(web, 9, 0.8));
    for (const sx of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(sx * 17, 30); f.lineTo(sx * 11.5, 30); f.lineTo(sx * 5, Lr - 14); f.lineTo(sx * 10, Lr - 14); f.closePath(); parts_.push(ext(f, 22, 1)); }
    return mergeGeometries(parts_);
  })();
  const bigShell = (() => { const s = discShape(28, 26); return ext(s, 20, 0.4); })();
  const smallBush = (() => { const s = discShape(12.3, 11); const g = ext(s, 22, 0.3); g.translate(0, E.rodLength, 0); return g; })();
  const rodBolts = (() => { const b1 = hexBolt(10, 6, 14, 3.5); b1.rotateZ(Math.PI); const g = []; for (const sx of [-1, 1]) { const c = bake(b1, [sx * 27, -8, 0], [0, 0, 0]); g.push(c); } return mergeGeometries(g); })();
  const pr = []; // piston+rod assemblies
  for (const c of CYLINDERS) {
    const grp = mk('pr_' + c.id, root);
    const piston = mk('piston', grp), rod = mk('rod', grp);
    mesh(pistonGeo, mats.machined, piston); mesh(ringGeo, mats.forged, piston); mesh(pinGeo, mats.polished, piston); mesh(bossGeo, mats.cast, piston); mesh(clipGeo, mats.gunmetal, piston);
    mesh(rodGeo, mats.forged, rod); mesh(bigShell, mats.bronze, rod); mesh(smallBush, mats.bronze, rod); mesh(rodBolts, mats.polished, rod);
    pr.push({ c, grp, piston, rod, axis: bankAxis(c.bank), zc: ZC(c.journal) + BANK_OFF[c.bank] });
  }

  // ------------------------------------------------------------------ banks
  const banks = {};
  const camStuff = []; const valves = []; const plugGroups = [];
  const chainAnchors = {};
  for (const bank of ['A', 'B']) {
    const off = BANK_OFF[bank], mir = MIR[bank];
    const outer = mk('bankRoot' + bank, root); outer.scale.x = mir;
    const frame = mk('frame' + bank, outer); frame.rotation.z = Math.PI / 4; frame.position.z = off;
    const zCen = -off, zLen = 482; // bank spans world z in [-241, 241]
    const bankParts = { frame, outer, off, mir };
    // --- cylinder block slab (hollow bores)
    const holes = [0, 1, 2, 3].map((k) => [0, -(ZC(k) - zCen), E.bore / 2]);
    const blk = mk('slab' + bank, frame); parts['slab' + bank] = blk;
    const slab = slabU(rrShape(150, 462, 14, holes), 90, U.deck, 2); slab.translate(0, 0, zCen);
    mesh(slab, matSlab[bank], blk);
    const sleeve = new THREE.Group(); const linerMat = mats.machined.clone(); linerMat.clippingPlanes = [planes[bank]]; // liners are sectioned with the block
    for (let k = 0; k < 4; k++) { const ln = lathe([[E.bore / 2 + 0.01, 90], [E.bore / 2 + 0.01, U.deck], [E.bore / 2 + 0.8, U.deck], [E.bore / 2 + 0.8, 90]], 48); const lm = mesh(ln, linerMat, sleeve); lm.position.set(0, 0, ZC(k)); }
    blk.add(sleeve);
    const mg = new Merger();
    for (let k = -2; k <= 2; k++) mg.add(matSlab[bank], new RoundedBoxGeometry(10, 128, 16, 3, 3), [-80, 150, k * 105 - 0 + (k === 0 ? 0 : 0)]);
    mg.build(blk);
    // oil gallery plugs on deck face edge
    // --- head
    const head = mk('head' + bank, frame); parts['head' + bank] = head; bankParts.head = head;
    {
      const g = mk('headStatic', head);
      const gk = slabU(rrShape(150, 462, 14, holes), U.deck, U.gasketTop, 0.2); gk.translate(0, 0, zCen); mesh(gk, mats.graphite, g);
      const wall = slabU(rrShape(150, 462, 14, holes.map((h) => [h[0], h[1], 44])), U.gasketTop, U.roof, 0.6); wall.translate(0, 0, zCen); mesh(wall, mats.cast, g);
      const roof = slabU(rrShape(150, 462, 14), U.roof + 0.2, U.headRoofTop, 3); roof.translate(0, 0, zCen); mesh(roof, mats.cast, g);
      const sm = new Merger();
      // upper walls and end walls, cam towers
      const wallTop = 302; // low curb only: valve train stays visible from the side
      for (const sp of [-1, 1]) sm.add(mats.cast, new RoundedBoxGeometry(14, wallTop - U.headRoofTop, 462, 3, 4), [sp * 54, (U.headRoofTop + wallTop) / 2, zCen]);
      for (const sz of [-1, 1]) sm.add(mats.cast, new RoundedBoxGeometry(106, wallTop - U.headRoofTop, 14, 3, 4), [0, (U.headRoofTop + wallTop) / 2, zCen + sz * 224]);
      for (const z of MAIN_Z) {
        sm.add(mats.cast, new RoundedBoxGeometry(96, 389 - U.headRoofTop, 18, 3, 4), [0, (U.headRoofTop + 389) / 2, z]);
        for (const sp of [-1, 1]) for (const sz of [-1, 1]) sm.add(mats.polished, socketBolt(10, 5, 5, 3), [sp * 33, 389, z + sz * 5.5]);
      }
      // head bolts (socket head) on the roof deck
      for (const z of [...MAIN_Z]) for (const sp of [-1, 1]) sm.add(mats.machined, socketBolt(15, 9, 12, 5), [sp * 67, U.headRoofTop, z]);
      // valve guide bosses + spring seats
      for (let k = 0; k < 4; k++) for (const [p, z] of [...VALVE_LAYOUT.intake, ...VALVE_LAYOUT.exhaust]) {
        sm.add(mats.gunmetal, cylY(7, 14, 20), [p, U.headRoofTop, ZC(k) + z]); sm.add(mats.gunmetal, cylY(12, 2, 24), [p, U.springBase - 2, ZC(k) + z]);
      }
      sm.build(g);
      for (let k = 0; k < 4; k++) { // spark plugs
        const pg = mk('plug', head); pg.position.set(0, U.headRoofTop, ZC(k));
        const hex = new THREE.CylinderGeometry(7.4, 7.4, 10, 6); hex.translate(0, 8, 0);
        mesh(hex, mats.machined, pg); mesh(lathe([[4.2, 13], [4.2, 70], [3.4, 76], [4.2, 82], [3.0, 82], [3.0, 13]], 24), mats.ceramic, pg);
        mesh(cylY(2, 14, 12, 82), mats.polished, pg); mesh(cylY(6.5, 6, 6, 12), mats.gunmetal, pg);
      }
    }
    // --- camshafts, valves
    const camMesh = { intake: null, exhaust: null }; const lobeGeo = {};
    const lobeG = (type) => lobeGeo[type] ??= (() => {
      const pts = []; for (let i = 0; i < 120; i++) { const b = (i / 120) * 360, d = b - 90, r = lobeRadius(type, ((d + 180) % 360 + 360) % 360 - 180); pts.push(new THREE.Vector2(Math.cos(b * D2R) * r, Math.sin(b * D2R) * r)); }
      return ext(new THREE.Shape(pts), 12, 0.6, 12);
    })();
    for (const type of ['intake', 'exhaust']) {
      const p = type === 'intake' ? 20 : -20, sg = (type === 'intake' ? 1 : -1) * mir;
      const cam = mk('cam_' + type, head); cam.position.set(p, U.camAxis, 0);
      const zA0 = -235 - off, zA1 = (type === 'intake' ? 262 : 250) - off;
      mesh(cylZ(11, zA1 - zA0, 24, zA0), mats.polished, cam);
      const lobes = []; const zs = type === 'intake' ? VALVE_LAYOUT.intake.map((v) => v[1]) : VALVE_LAYOUT.exhaust.map((v) => v[1]);
      for (const c of CYLINDERS.filter((c) => c.bank === bank)) for (const dz of zs) {
        const lm = mesh(lobeG(type), mats.polished, cam); lm.position.z = ZC(c.journal) + dz;
        const c0 = type === 'intake' ? 0 : 9, f = fireTdc(c.id), pk = CAM[type].peakPsi;
        lm.rotation.z = (180 - sg * (f + pk) / 2 - c0) * D2R; // lobe offset so nose peaks at psi=peak (see derivation in docs)
        lobes.push(lm);
      }
      for (const z of MAIN_Z) mesh(cylZ(13, 14, 24, -7), mats.forged, cam).position.z = z; // journals at the caps
      // end gear (1:1 pair between the two cams)
      const gear = mesh(ext(gearShape(20, 20, 3.4, 11), 8, 0.5), mats.gunmetal, cam); gear.position.z = ZGEAR - off;
      gear.rotation.z = 0;
      camMesh[type] = { cam, sg, c0: type === 'intake' ? 0 : 9 };
      if (type === 'intake') { const sp = mk('sprocketHolder', cam); sp.position.z = ZCHAIN - off; mesh(ext(gearShape(48, 72.82, 5, 11), 8, 0.7), mats.gunmetal, sp); const bolt = mesh(hexBolt(14, 6, 2, 4), mats.polished, sp); bolt.rotation.x = Math.PI / 2; bolt.position.z = 10; bankParts.sprocket = sp; }
    }
    bankParts.cams = camMesh;
    // valve train
    const vgeo = {};
    const valveG = (R) => vgeo[R] ??= lathe([[0, 0], [R - 1.5, 0], [R, 1.2], [R, 2.6], [R - 2.5, 4.5], [7, 9], [3.5, 17], [3.5, U.stemTop - U.roof], [0, U.stemTop - U.roof]], 32);
    const bucketG = lathe([[0, U.bucketTop - U.roof], [15.4, U.bucketTop - U.roof], [16, U.bucketTop - U.roof - 0.6], [16, U.bucketTop - U.roof - 18], [14.4, U.bucketTop - U.roof - 18], [14.4, U.bucketTop - U.roof - 2], [0, U.bucketTop - U.roof - 2]], 32);
    const retG = lathe([[3.7, 0], [11, 0], [11, 4], [6, 6.5], [3.7, 8]], 24);
    for (let k = 0; k < 4; k++) {
      const c = CYLINDERS.find((c) => c.bank === bank && c.journal === k);
      for (const type of ['intake', 'exhaust']) for (const [p, z] of VALVE_LAYOUT[type]) {
        const vg = mk('valve', head); vg.position.set(p, U.roof, ZC(k) + z);
        const R = type === 'intake' ? E.intakeValveDia / 2 : E.exhaustValveDia / 2;
        mesh(valveG(R), mats.polished, vg); mesh(bucketG, mats.machined, vg);
        const rt = mesh(retG, mats.gunmetal, vg); rt.position.y = U.retainer - U.roof;
        // spring: genuine helix with dynamic pitch
        const SEG = 130, RAD = 6, sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * RAD * 3), 3)); sg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((SEG + 1) * RAD * 3), 3));
        const idx = []; for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * RAD + j, b = i * RAD + (j + 1) % RAD, c2 = (i + 1) * RAD + j, d = (i + 1) * RAD + (j + 1) % RAD; idx.push(a, c2, b, b, c2, d); }
        sg.setIndex(idx);
        const sm = mesh(sg, mats.gunmetal, head); sm.position.set(p, 0, ZC(k) + z); sm.frustumCulled = false;
        valves.push({ vg, spring: sm, geo: sg, SEG, RAD, type, c, bank, p, k, sgn: 0 });
      }
    }
    // --- headers (exhaust), bank-local
    const hdr = mk('headers' + bank, frame); parts['hdr' + bank] = hdr; bankParts.hdr = hdr;
    {
      const pk = [-230, -194, -158, -122];
      const coll = new THREE.Vector3(-165, 130, -215);
      for (let k = 0; k < 4; k++) {
        const zk = ZC(k), pp = pk[k];
        const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-75, 262, zk), new THREE.Vector3(-110, 262, zk), new THREE.Vector3(pp, 228, zk - 4), new THREE.Vector3(pp, 160, zk - 34), new THREE.Vector3(pp, 130, zk - 90), new THREE.Vector3(pp, 130, -150), new THREE.Vector3(-170, 130, -205), coll.clone()], false, 'centripetal');
        const tg = new THREE.TubeGeometry(path, 160, 17, 20, false), n = tg.attributes.position.count, col = new Float32Array(n * 3), per = 21;
        for (let i = 0; i < n; i++) { const t = Math.floor(i / per) / 160, h = smooth((t - 0.55) / 0.45) * 0.55; col[i * 3] = 1 - 0.0 * h; col[i * 3 + 1] = 1 - 0.14 * h; col[i * 3 + 2] = 1 - 0.34 * h; }
        tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); mesh(tg, mats.stainless, hdr);
        const fl = mesh(ext(rrShape(52, 62, 8, [[0, 0, 17]]), 9, 1.2), mats.stainless, hdr); fl.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fl.geometry.attributes.position.count * 3).fill(1), 3));
        fl.rotation.y = Math.PI / 2; fl.position.set(-79, 262, zk);
        const wm = mesh(new THREE.TorusGeometry(17.3, 0.9, 6, 24), mats.polished, hdr); wm.rotation.y = Math.PI / 2; wm.position.set(-118, 262, zk); // weld bead
        for (const dz of [-1, 1]) { const b = mesh(hexBolt(9, 5, 6, 3), mats.machined, hdr); b.rotation.z = Math.PI / 2; b.position.set(-82, 262 + 25, zk + dz * 20); b.rotation.z = -Math.PI / 2; b.position.x = -84; }
      }
      const cg = new THREE.CylinderGeometry(32, 28, 120, 28, 1, true); cg.rotateX(Math.PI / 2);
      const cc = new THREE.Color(); const col = new Float32Array(cg.attributes.position.count * 3); for (let i = 0; i < cg.attributes.position.count; i++) { const z = cg.attributes.position.getZ(i); const h = smooth((-z + 0) / 60) * 0.7; col[i * 3] = 1; col[i * 3 + 1] = 1 - 0.18 * h; col[i * 3 + 2] = 1 - 0.46 * h; }
      cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const cm = mesh(cg, mats.stainless, hdr); cm.position.set(-165, 130, -275);
      const ring = new THREE.TorusGeometry(31, 3, 8, 28); const rm = mesh(ring, mats.stainless, hdr); rm.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ring.attributes.position.count * 3).fill(1), 3)); rm.position.set(-165, 130, -335);
    }
    // --- valve cover
    const cov = mk('cover' + bank, frame); parts['cover' + bank] = cov; bankParts.cover = cov;
    {
      const cg = slabU(rrShape(128, 478, 18, [0, 1, 2, 3].map((k) => [0, -(ZC(k) - zCen), 12])), 392, 424, 5); cg.translate(0, 0, zCen); mesh(cg, mats.machined, cov);
      const rib = new Merger();
      for (let i = -7; i <= 7; i++) rib.add(mats.cast, new RoundedBoxGeometry(110, 4, 6, 1, 1), [0, 424.5, zCen + i * 28]);
      for (let k = 0; k < 4; k++) { // coil-on-plug boots
        rib.add(mats.graphite, lathe([[11, 0], [14, 4], [14, 44], [10, 50], [9, 52]], 24), [0, 424, ZC(k)]);
        rib.add(mats.polished, new THREE.TorusGeometry(15, 1.4, 6, 24), [0, 428, ZC(k)], [Math.PI / 2, 0, 0]);
      }
      rib.build(cov);
      const gk = slabU(rrShape(128, 478, 18, [0, 1, 2, 3].map((k) => [0, -(ZC(k) - zCen), 12])), 389, 392, 0.4); gk.translate(0, 0, zCen); mesh(gk, mats.graphite, cov);
    }
    banks[bank] = bankParts;
    // cover bolts (animated individually)
    bankParts.coverBolts = [];
    for (const z of [-196, -112, -28, 28, 112, 196]) for (const sp of [-1, 1]) {
      const b = mesh(hexBolt(12, 7, 28, 4), mats.polished, cov); b.position.set(sp * 54, 389 - 24 + 0, z + zCen * 0 + (z > 0 ? -zCen * 0 : 0)); b.position.y = 424 - 4 + 4; b.userData.base = b.position.clone();
      b.position.y = 424; b.userData.base = b.position.clone();
      b.geometry = b.geometry; bankParts.coverBolts.push(b);
    }
  }

  // ------------------------------------------------------------------ intake manifold (world mm space)
  parts.manifold = mk('manifold'); const manifoldBolts = [];
  {
    const pl = new THREE.CapsuleGeometry(60, 330, 12, 36); pl.rotateX(Math.PI / 2); mesh(pl, mats.manifold, parts.manifold).position.set(0, 312, -15);
    for (const sx of [-1, 1]) { const sh = new RoundedBoxGeometry(46, 22, 300, 6, 5); mesh(sh, mats.manifold, parts.manifold).position.set(sx * 54, 360, -15); }
    const tb = mk('throttle', parts.manifold); tb.position.set(0, 312, -200);
    mesh(cylZ(42, 56, 40, -56), mats.manifold, tb); mesh(cylZ(48, 8, 40, -8), mats.machined, tb); mesh(cylZ(30, 8, 30, 0), mats.graphite, tb).position.z = 0;
    const bf = mesh(new THREE.CylinderGeometry(36, 36, 3, 32), mats.polished, tb); bf.rotation.x = 1.2; bf.position.z = -30;
    for (const a of [0, 1, 2, 3, 4, 5]) { const b = mesh(hexBolt(9, 5, 4, 3), mats.polished, tb); b.rotation.x = -Math.PI / 2; b.position.set(Math.cos(a * 1.047) * 44, Math.sin(a * 1.047) * 44, 0); }
    const cm = mesh(cylY(9, 40, 20), mats.graphite, tb); cm.position.set(0, 42, -28);
    root.updateMatrixWorld(true);
    for (const bank of ['A', 'B']) {
      const fr = banks[bank].frame;
      for (let k = 0; k < 4; k++) {
        const zk = ZC(k);
        const L = (p, u, z) => new THREE.Vector3(p, u, z).applyMatrix4(fr.matrix).applyMatrix4(banks[bank].outer.matrix);
        const P0 = L(75, 262, zk), N = L(76, 263, zk).sub(L(75, 262, zk)).normalize();
        const mid = P0.clone().addScaledVector(N, 52), end = new THREE.Vector3(Math.sign(P0.x) * 40, 312, zk + banks[bank].off * 0 - 15 + (zk + 15) * 0.55);
        const curve = new THREE.CatmullRomCurve3([P0.clone().addScaledVector(N, 2), mid, new THREE.Vector3(P0.x * 0.55, 300, zk - 6), end], false, 'centripetal');
        mesh(new THREE.TubeGeometry(curve, 40, 20, 20, false), mats.manifold, parts.manifold);
        const ang = Math.atan2(N.y, N.x);
        const fl = mesh(ext(rrShape(62, 70, 8), 10, 1.5), mats.manifold, parts.manifold); fl.position.copy(P0).addScaledVector(N, 8); fl.rotation.set(0, Math.PI / 2, 0); fl.rotation.order = 'ZYX'; fl.rotation.set(0, Math.PI / 2, 0); fl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), N); fl.position.z = zk;
        for (const dz of [-1, 1]) {
          const b = mesh(hexBolt(9, 5, 14, 3), mats.polished, parts.manifold); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), N);
          const bp = P0.clone().addScaledVector(N, 13); bp.z = zk + dz * 24; b.position.copy(bp); b.userData = { base: bp.clone(), N: N.clone() }; manifoldBolts.push(b);
        }
      }
    }
  }
  // ------------------------------------------------------------------ timing drive (chain, cover)
  parts.cover = mk('timingCover');
  const chain = (() => {
    const pitch = 9.525, Rc = pitch / (2 * Math.sin(Math.PI / 24)), Rk = pitch / (2 * Math.sin(Math.PI / 48));
    root.updateMatrixWorld(true);
    const cent = (bank) => { const v = new THREE.Vector3(20, U.camAxis, 0).applyMatrix4(banks[bank].frame.matrix).applyMatrix4(banks[bank].outer.matrix); return new THREE.Vector2(v.x, v.y); };
    const circles = [{ c: new THREE.Vector2(0, 0), r: Rc, name: 'crank' }, { c: cent('B'), r: Rk, name: 'B' }, { c: cent('A'), r: Rk, name: 'A' }]; // CCW order
    const segs = []; const n = circles.length;
    const tang = circles.map((a, i) => { const b = circles[(i + 1) % n], d = b.c.clone().sub(a.c), D = d.length(); d.divideScalar(D); const cg = (a.r - b.r) / D, sg = Math.sqrt(1 - cg * cg), right = new THREE.Vector2(d.y, -d.x); const nrm = d.clone().multiplyScalar(cg).addScaledVector(right, sg); return { t1: a.c.clone().addScaledVector(nrm, a.r), t2: b.c.clone().addScaledVector(nrm, b.r), ang: Math.atan2(nrm.y, nrm.x) }; });
    const pts = [];
    for (let i = 0; i < n; i++) {
      const c = circles[i], tin = tang[(i + n - 1) % n], tout = tang[i];
      let a0 = tin.ang, a1 = tout.ang; while (a1 < a0) a1 += Math.PI * 2;
      c.a0 = a0; c.a1 = a1; c.arcLen = (a1 - a0) * c.r;
      const m = Math.max(8, Math.ceil((a1 - a0) / 0.03)); for (let j = 0; j < m; j++) { const a = a0 + (a1 - a0) * j / m; pts.push([c.c.x + Math.cos(a) * c.r, c.c.y + Math.sin(a) * c.r, i]); }
      const dl = tout.t1.distanceTo(tout.t2), m2 = Math.ceil(dl / 4); for (let j = 0; j < m2; j++) { const q = tout.t1.clone().lerp(tout.t2, j / m2); pts.push([q.x, q.y, -1]); }
    }
    // resample uniformly
    const cum = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const Ltot = cum[pts.length], M = 4096, tab = new Float32Array(M * 3);
    for (let i = 0, j = 0; i < M; i++) { const s = (i / M) * Ltot; while (cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j]), a = pts[j], b = pts[(j + 1) % pts.length]; tab[i * 3] = a[0] + (b[0] - a[0]) * f; tab[i * 3 + 1] = a[1] + (b[1] - a[1]) * f; tab[i * 3 + 2] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    const N = Math.round(Ltot / pitch), pe = Ltot / N;
    const at = (s) => { s = ((s % Ltot) + Ltot) % Ltot; const f = (s / Ltot) * M, i = Math.floor(f) % M, j = (i + 1) % M, k = f - Math.floor(f); return [tab[i * 3] * (1 - k) + tab[j * 3] * k, tab[i * 3 + 1] * (1 - k) + tab[j * 3 + 1] * k]; };
    // path position (arc length) where each circle's wrap starts
    let sAcc = 0; for (let i = 0; i < n; i++) { circles[i].sStart = sAcc; sAcc += circles[i].arcLen; sAcc += tang[i].t1.distanceTo(tang[i].t2); }
    // sprocket phase: roller at s=k*pe+s0 (phi=0, s0=0): find first roller on each wrap, align tooth gap
    const phase = {};
    for (const c of circles) { let sRoller = Math.ceil(c.sStart / pe) * pe, th = c.a0 + (sRoller - c.sStart) / c.r; const da = (Math.PI * 2) / (c.name === 'crank' ? 24 : 48); phase[c.name] = ((th - 0.5 * da) % da + da) % da; }
    const plateG = (() => { const g = new RoundedBoxGeometry(pe * 1.08, 7.2, 1.6, 0.4, 2); return g; })(), rollG = cylZ(3.1, 9, 10, -4.5), pinG = cylZ(1.6, 12.4, 8, -6.2);
    const plates = new THREE.InstancedMesh(plateG, mats.gunmetal, N * 2), rolls = new THREE.InstancedMesh(rollG, mats.polished, N), pins = new THREE.InstancedMesh(pinG, mats.forged, N);
    for (const im of [plates, rolls, pins]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; parts.chain.add(im); }
    // guides and tensioner (follow the path, sit on the inside of the loop)
    const guideAt = (s0, s1, off, w = 6) => { const L = [], R = []; for (let s = s0; s <= s1; s += 6) { const [x, y] = at(s), [x2, y2] = at(s + 1); const a = Math.atan2(y2 - y, x2 - x); L.push(new THREE.Vector2(x + Math.sin(a) * -off, y + Math.cos(a) * off)); R.push(new THREE.Vector2(x + Math.sin(a) * -(off + w), y + Math.cos(a) * (off + w))); } const sh = new THREE.Shape([...L, ...R.reverse()]); const m = mesh(ext(sh, 9, 1), mats.gunmetal, parts.chain); m.position.z = ZCHAIN; };
    const seg0 = circles[0].sStart + circles[0].arcLen; // crank -> B cam straight
    guideAt(seg0 + 40, seg0 + 230, 9); const seg2 = circles[2].sStart + circles[2].arcLen; guideAt(seg2 + 40, seg2 + 150, 9);
    return { N, pe, Ltot, at, circles, phase, plates, rolls, pins, Rc, Rk, tang };
  })();
  // sprocket phase alignment
  crankSprocket.rotation.z = chain.phase.crank;
  for (const bank of ['A', 'B']) banks[bank].sprocket.rotation.z = MIR[bank] * chain.phase[bank];
  {
    // timing cover: hull of offset circles
    const hullPts = []; for (const c of chain.circles) for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; hullPts.push(new THREE.Vector2(c.c.x + Math.cos(a) * (c.r + 30), c.c.y + Math.sin(a) * (c.r + 30))); }
    hullPts.sort((a, b) => a.x - b.x || a.y - b.y); const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); const lo = [], up = [];
    for (const p of hullPts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of [...hullPts].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const hull = [...lo.slice(0, -1), ...up.slice(0, -1)];
    const plateSh = new THREE.Shape(hull); const h = new THREE.Path(); h.absarc(0, 0, 34, 0, Math.PI * 2, true); plateSh.holes.push(h);
    const plate = mesh(ext(plateSh, 12, 2), mats.cast, parts.cover); plate.position.z = 276;
    const inner = hull.map((p) => p.clone().multiplyScalar(0.93)); const wallSh = new THREE.Shape(hull); wallSh.holes.push(new THREE.Path(inner.reverse()));
    const wall = mesh(ext(wallSh, 36, 2), mats.cast, parts.cover); wall.position.z = FRONT + 18 - 0 + 0;
    mesh(lathe([[30, 0], [40, 0], [44, 4], [44, 12], [38, 14], [30, 14]], 40).rotateX(Math.PI / 2), mats.gunmetal, parts.cover).position.z = 282;
    const mg = new Merger();
    for (let i = 0; i < hull.length; i += Math.ceil(hull.length / 14)) mg.add(mats.polished, socketBolt(13, 6, 4, 4), [hull[i].x * 0.965, hull[i].y * 0.965, 282], [Math.PI / 2, 0, 0]);
    mg.build(parts.cover);
  }
  // spark/glow meshes
  const glow = CYLINDERS.map((c) => {
    const g = new THREE.Group(); root.add(g);
    const mk3 = (mat, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 28, 1, true), mat.clone()); m.renderOrder = 5; g.add(m); return m; };
    return { c, g, core: mk3(mats.glowCore, 1), mid: mk3(mats.glowMid, 1), out: mk3(mats.glowOuter, 1) };
  });

  // ------------------------------------------------------------------ per-frame update
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const tmp = new THREE.Vector3();
  function updateSprings() {
    for (const v of valves) {
      const lift = v.lift ?? 0, base = U.springBase, top = U.retainer - lift, h = top - base, w = 2.6, rc = 9.6, nc = 6.2;
      const pos = v.geo.attributes.position, nor = v.geo.attributes.normal; let o = 0;
      for (let i = 0; i <= v.SEG; i++) {
        const t = i / v.SEG, th = t * nc * Math.PI * 2, y = base + w / 2 + (h - w) * t;
        const cx = Math.cos(th) * rc, cz = Math.sin(th) * rc;
        const tg = V3(-Math.sin(th) * rc * nc * Math.PI * 2, (h - w), Math.cos(th) * rc * nc * Math.PI * 2).normalize();
        const rad = V3(Math.cos(th), 0, Math.sin(th)), bi = tg.clone().cross(rad).normalize(), nn = bi.clone().cross(tg).normalize();
        for (let j = 0; j < v.RAD; j++) { const a = (j / v.RAD) * Math.PI * 2, d = nn.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
          pos.setXYZ(o, cx + d.x * w / 2, y + d.y * w / 2, cz + d.z * w / 2); nor.setXYZ(o, d.x, d.y, d.z); o++; }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    }
  }
  function update(st) {
    const phi = st.phi, ex = st.ex ?? {}, e = (k) => ex[k] ?? 0;
    // crank
    crank.rotation.z = phi * D2R; parts.crankT.position.set(0, -300 * e('crank'), 0);
    // pistons and rods
    for (const q of pr) {
      const cs = cylinderState(q.c, phi), ang = (q.c.bank === 'A' ? 1 : -1) * Math.PI / 4;
      q.piston.position.set(cs.wrist.x, cs.wrist.y, q.zc); q.piston.rotation.z = ang;
      const d = { x: cs.wrist.x - cs.pin.x, y: cs.wrist.y - cs.pin.y };
      q.rod.position.set(cs.pin.x, cs.pin.y, q.zc); q.rod.rotation.z = Math.atan2(-d.x, d.y);
      q.grp.position.set(q.axis.x * 320 * e('pist'), q.axis.y * 320 * e('pist'), 0);
      q.cs = cs;
    }
    // valve train
    for (const bank of ['A', 'B']) {
      const b = banks[bank], m = b.mir;
      b.cams.intake.cam.rotation.z = (m * phi / 2) * D2R; b.cams.exhaust.cam.rotation.z = (-m * phi / 2 + 9) * D2R;
      b.sprocket.parent.rotation.z = (m * phi / 2) * D2R;
    }
    for (const v of valves) {
      const cam = banks[v.bank].cams[v.type].cam, lobeIdx = null;
      const cyl = v.c, ps = psi(cyl.id, phi), pk = CAM[v.type].peakPsi;
      // lift from the actual cam rotation: alpha = lobe-nose angle relative to follower direction
      const sg = banks[v.bank].cams[v.type].sg, c0 = v.type === 'intake' ? 0 : 9;
      const shaft = sg * phi / 2 + c0, off = 180 - sg * (fireTdc(cyl.id) + pk) / 2 - c0, theta = shaft + off, alpha = theta - 180;
      v.lift = valveLift(v.type, alpha); v.vg.position.y = U.roof - v.lift;
    }
    updateSprings();
    // headers / heads / blocks (bank-local offsets)
    for (const bank of ['A', 'B']) {
      const b = banks[bank];
      parts['head' + bank].position.set(0, 460 * e('heads'), 0);
      parts['hdr' + bank].position.set(-300 * e('hdr'), 0, 0);
      parts['slab' + bank].position.set(0, 0, 0);
      parts['cover' + bank].position.set(0, 240 * (st.cLift ?? 0) + 140 * (st.cSlide ?? 0), -760 * (st.cSlide ?? 0));
      for (const bt of b.coverBolts) { bt.position.copy(bt.userData.base); bt.position.y += 44 * (st.cBolt ?? 0); bt.rotation.y = 7 * Math.PI * (st.cBolt ?? 0); }
    }
    // manifold & bolts
    const mb = st.mBolt ?? 0;
    parts.manifold.position.set(0, 240 * (st.mLift ?? 0) + 90 * (st.mSlide ?? 0), -680 * (st.mSlide ?? 0));
    for (const bt of manifoldBolts) { bt.position.copy(bt.userData.base).addScaledVector(bt.userData.N, 46 * mb); bt.quaternion.setFromUnitVectors(V3(0, 1, 0), bt.userData.N); bt.rotateY(7 * Math.PI * mb); }
    // front end
    { const f = st.fCover ?? 0, a = smooth(Math.min(1, f / 0.35)), b2 = smooth(Math.min(1, Math.max(0, (f - 0.35) / 0.3))), c2 = smooth(Math.min(1, Math.max(0, (f - 0.65) / 0.35))); parts.cover.position.set(0, 700 * b2, 260 * a - 1260 * c2); }
    parts.chain.position.set(0, 0, 300 * e('chain')); crankSprocket.position.z = 0; // sprocket stays on crank until the crank drops; chain leaves earlier
    parts.pulley.position.set(0, -300 * e('crank') * 0, 560 * e('pulley'));
    parts.fly.position.set(0, -300 * e('crank'), -360 * e('fly'));
    parts.lower.position.set(0, -480 * e('pan'), 0);
    // chain links
    {
      const s0 = chain.Rc * phi * D2R, N = chain.N, pe = chain.pe, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
      const R = []; for (let i = 0; i <= N; i++) R.push(chain.at(s0 + i * pe));
      for (let i = 0; i < N; i++) {
        const a = R[i], b = R[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        Q.setFromAxisAngle(V3(0, 0, 1), ang);
        M.compose(P.set(a[0], a[1], ZCHAIN), new THREE.Quaternion(), Sc); chain.rolls.setMatrixAt(i, M); chain.pins.setMatrixAt(i, M);
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        for (const s of [-1, 1]) { M.compose(P.set(mx, my, ZCHAIN + s * 4.7), Q, Sc); chain.plates.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), M); }
      }
      for (const im of [chain.plates, chain.rolls, chain.pins]) im.instanceMatrix.needsUpdate = true;
    }
    // combustion glow
    for (const g of glow) {
      const ps0 = psi(g.c.id, phi), pc = ps0 > 360 ? ps0 - 720 : ps0, on = st.glow ?? 0;
      const rise = smooth((pc + 4) / 14), dec = 1 - smooth((pc - 18) / 140), I = pc < -4 || pc > 160 ? 0 : rise * dec * on;
      const q = pr.find((x) => x.c === g.c), crown = q.cs.wristAlong + 32, roof = U.roof, h = Math.max(0.5, roof - crown);
      g.g.visible = I > 0.002; if (!g.g.visible) continue;
      const ax = q.axis, mid = crown + h / 2; g.g.position.set(ax.x * mid, ax.y * mid, q.zc); g.g.rotation.z = (g.c.bank === 'A' ? 1 : -1) * Math.PI / 4;
      const grow = 0.55 + 0.45 * smooth(pc / 45);
      g.core.scale.set(20 * grow, h, 20 * grow); g.mid.scale.set(33 * grow, h, 33 * grow); g.out.scale.set(43.5, h, 43.5);
      g.core.material.opacity = 0.62 * I; g.mid.material.opacity = 0.34 * I; g.out.material.opacity = 0.16 * I;
    }
    // clipping planes (world units; engine root carries scale 0.01 and its own offset)
    const rw = new THREE.Vector3(); root.getWorldPosition(rw);
    const k = root.parent ? root.parent.scale.x : 1;
    for (const bk of ['A', 'B']) { const n = planes[bk].normal; planes[bk].constant = -n.dot(rw) + (st.cutP ?? 120) * k; }
    planes.Z.constant = (st.cutZ ?? 600) * k + rw.z;
  }
  return { root, parts, mats, update, banks, valves, chain, pr, planes };
}
