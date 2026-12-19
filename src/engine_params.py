"""Single source of truth for the V8 engine dimensions.  Pure Python, no dependencies.

Units: millimetres and degrees.  World frame: X along the crankshaft (front = -X),
Z up, Y to the right.  Angles in the YZ plane are measured from +Z toward +Y.
Every dimension is an original placeholder chosen for plausibility, not copied from a real engine.
"""
import math

D2R = math.pi / 180.0

# ---- crank-slider -----------------------------------------------------------------------
STROKE = 92.0
R_CRANK = STROKE / 2.0          # 46 mm
ROD_L = 152.0                   # centre-to-centre
BORE = 96.0

# ---- layout -----------------------------------------------------------------------------
BANK_ANGLE = 45.0               # 90 degree V
PIN_X = (-165.0, -55.0, 55.0, 165.0)       # crank pin centres along X (110 mm bore pitch)
PIN_ANGLE = (0.0, 90.0, 270.0, 180.0)      # cross-plane crank, front to rear, at crank angle 0
STAGGER = 10.5                  # each bank's cylinder is offset +-10.5 mm from its crank pin centre
FIRING_ORDER = (1, 8, 4, 3, 6, 5, 7, 2)
# cam phase: which of the two TDCs per 720 deg is the firing TDC (found by exhaustive search)
FIRE_TDC_OFFSET = {1: 0, 2: 360, 3: 0, 4: 0, 5: 360, 6: 360, 7: 360, 8: 0}

# ---- crank, rod, piston ------------------------------------------------------------------
MAIN_R, PIN_R = 31.0, 26.5
PIN_LEN = 42.0
WEB_T = 14.0
CW_R = 70.0                     # counterweight radius
ROD_W = 19.0
BEARING_T = 2.0
PISTON_D = 95.8
PISTON_COMP_H = 35.0            # wrist pin centre to crown
PISTON_SKIRT = 28.0             # wrist pin centre to skirt bottom
WRISTPIN_R = 11.0
SLEEVE_ID, SLEEVE_OD = 96.0, 108.0
SLEEVE_BOTTOM_U = 114.0         # sleeve lower end, along the bore axis from the crank centre
DECK_U = 235.0                  # block deck plane
HEAD_BOTTOM_U = 236.5
HEAD_TOP_U = 272.0

# ---- camshaft and valve train ----------------------------------------------------------------
CAM_Z = 135.0                   # camshaft axis height above the crank axis (was 102: lobes then swept through the crank, pistons and rods)
CAM_RB = 33.0                   # flat tappet base circle radius (raised from 28: nose radius of curvature was 0.1 mm)
CAM_JOURNAL_R = 19.0
LOBE_W = 14.0
LIFTER_R = 13.0
LIFTER_LEN_FACE_TO_SOCKET = 55.0   # lifter face to pushrod ball centre
LASH = 0.03                     # mm, deliberate clearance on every sliding contact
ROCKER_PIVOT_U = 340.0
ROCKER_PIVOT_W = -45.0
ROCKER_PAD_ARM = 45.0           # pivot to valve-tip pad
ROCKER_SEAT = (-9.0, -30.0)     # pushrod ball centre relative to pivot (du, dw) at rest
PAD_R = 6.0
VALVE_HEAD_U = 237.0            # closed valve head bottom face
VALVE_LEN = 97.0                # head bottom face to stem tip
SPRING_BASE_U = 283.0
SPRING_LEN = 39.0               # installed length (closed valve)
RETAINER_Z = 85.0               # retainer height above valve head bottom face
VALVE_X_OFFSET = {'I': -21.0, 'E': 22.0}
VALVE_HEAD_D = {'I': 44.0, 'E': 37.0}
VALVE_LIFT = {'I': 11.0, 'E': 10.5}
# crank degrees relative to the firing TDC at which the valve is at peak lift
VALVE_PEAK = {'I': 470.0, 'E': 250.0}      # intake opens 10 BTDC, closes 50 ABDC; exhaust opens 50 BBDC, closes 10 ATDC
VALVE_DURATION = 240.0          # crank degrees (cam degrees = half)

# ---- master clock -----------------------------------------------------------------------
FPS = 30
DISPLAY_CRANK_DEG_PER_S = 180.0        # preview speed = 30 rpm crank (slow, readable); audio rate is a Phase 3 decision


def cyl_bank(n):
    return 45.0 if n % 2 == 1 else -45.0


def cyl_pin(n):
    return (n - 1) // 2


def cyl_x(n):
    """X of the cylinder axis (rods of the two banks sit side by side on one crank pin)."""
    return PIN_X[cyl_pin(n)] + (-STAGGER if n % 2 == 1 else STAGGER)


def valve_x(n, kind):
    return cyl_x(n) + VALVE_X_OFFSET[kind]


def phi_fire(n):
    """Crank angle (0..720) at which cylinder n is at firing TDC."""
    base = (cyl_bank(n) - PIN_ANGLE[cyl_pin(n)]) % 360.0
    return (base + FIRE_TDC_OFFSET[n]) % 720.0


def bank_frame(beta_deg):
    """Unit vectors in (Y,Z): axial u (up the bore) and lateral w (negative = toward the valley)."""
    b = beta_deg * D2R
    s = 1.0 if beta_deg > 0 else -1.0
    u = (math.sin(b), math.cos(b))
    w = (s * math.cos(b), -s * math.sin(b))
    return u, w
