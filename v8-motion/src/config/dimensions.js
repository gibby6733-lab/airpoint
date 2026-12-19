// Single source of truth for engineering dimensions.
// Units: millimetres here. 1 Three.js world unit = 100 mm (see MM_TO_UNIT).
export const MM_TO_UNIT = 0.01;
export const mm = (v) => v * MM_TO_UNIT;

export const ENGINE = {
  bankAngleDeg: 90,            // included V angle; each bank 45 deg from vertical
  cylinders: 8,
  bore: 92,
  stroke: 94,
  crankRadius: 47,             // stroke / 2
  rodLength: 154,              // centre-to-centre
  cylinderPitch: 105,
  deckHeight: 233,             // crank axis to deck, measured along bore axis
  compressionHeight: 32,
  pistonSkirtDia: 91.95,
  mainJournalDia: 62,
  rodJournalDia: 52,
  wristPinDia: 22,
  intakeValveDia: 35,
  exhaustValveDia: 29,
  intakeLift: 11,
  exhaustLift: 10,
  mainBearings: 5,
  camshafts: 4,
  valvesPerCylinder: 4,
};

// Crank-pin offsets (deg), front (+Z) to rear (-Z). Cross-plane.
export const CRANK_PIN_ANGLES = [0, 90, 270, 180];

// Cylinder -> crank journal index (0 = front). Banks share journals.
export const CYLINDERS = [
  ...[0, 1, 2, 3].map((j) => ({ id: `A${j + 1}`, bank: 'A', journal: j })),
  ...[0, 1, 2, 3].map((j) => ({ id: `B${j + 1}`, bank: 'B', journal: j })),
];

// Valve events, degrees of crank angle relative to the stroke reference.
export const VALVE_TIMING = {
  intakeOpenBTDC: 10,
  intakeCloseABDC: 40,
  exhaustOpenBBDC: 45,
  exhaustCloseATDC: 10,
};

export const displacementLitres = () =>
  (Math.PI / 4) * ENGINE.bore ** 2 * ENGINE.stroke * ENGINE.cylinders / 1e6;

// Axial layout along each bank axis (mm from crank axis). Chamber is a 7 mm pent-roof recess
// above the 233 mm deck so valves clear the piston at overlap (documented deviation).
export const U = {
  deck: 233, gasketTop: 234, roof: 240, headRoofTop: 282,
  springBase: 288, retainer: 324, bucketTop: 345, camAxis: 358, stemTop: 338,
  coverBase: 400, coverTop: 428,
};
export const VALVE_LAYOUT = { // bank-local (p across, z along), per cylinder
  intake: [[20, 19], [20, -19]], exhaust: [[-20, 16], [-20, -16]],
};
