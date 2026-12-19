"""Deterministic kinematics of the whole engine.  Pure Python (math only), so it runs both in
system Python (validation) and inside Blender (pose evaluation).  One master clock drives everything:
frame -> crank angle phi; the camshaft angle is exactly phi/2.
"""
import math
from engine_params import *

# ---------------------------------------------------------------- master clock
def crank_angle(frame, deg_per_s=DISPLAY_CRANK_DEG_PER_S, fps=FPS):
    return frame * deg_per_s / fps


def cam_angle(phi):
    return phi / 2.0            # four-stroke: camshaft turns at exactly half crank speed


def wrap180(a):
    return (a + 180.0) % 360.0 - 180.0

# ---------------------------------------------------------------- crank slider
def pin_theta(n, phi):
    return PIN_ANGLE[cyl_pin(n)] + phi


def piston_s(n, phi):
    """Distance from crank axis to wrist pin along the bore axis (crank-slider geometry)."""
    a = (pin_theta(n, phi) - cyl_bank(n)) * D2R
    return R_CRANK * math.cos(a) + math.sqrt(ROD_L ** 2 - (R_CRANK * math.sin(a)) ** 2)


def rod_state(n, phi):
    """Crank pin and rod orientation in the bank frame (X, w, u)."""
    a = (pin_theta(n, phi) - cyl_bank(n)) * D2R
    u_pin = R_CRANK * math.cos(a)
    sgn = 1.0 if cyl_bank(n) > 0 else -1.0
    # lateral axis w = sgn*(cos b, -sin b) in (Y,Z); crank pin = R (sin th, cos th)
    th = pin_theta(n, phi) * D2R
    b = cyl_bank(n) * D2R
    wy, wz = sgn * math.cos(b), -sgn * math.sin(b)
    w_pin = R_CRANK * (math.sin(th) * wy + math.cos(th) * wz)
    s = piston_s(n, phi)
    dw, du = -w_pin, s - u_pin
    gamma = math.atan2(-dw, du)     # rotation about the bank X axis taking +u onto the rod axis
    return dict(u_pin=u_pin, w_pin=w_pin, s=s, gamma=gamma, length=math.hypot(dw, du))

# ---------------------------------------------------------------- valve train geometry (bank frame)
U_CAM = CAM_Z * math.cos(BANK_ANGLE * D2R)       # cam axis projected on the bore axis
W_CAM = -CAM_Z * math.sin(BANK_ANGLE * D2R)      # lateral position of the lifter line (toward the valley)
B0_U = U_CAM + CAM_RB + LIFTER_LEN_FACE_TO_SOCKET
S0_U = ROCKER_PIVOT_U + ROCKER_SEAT[0]
S0_W = ROCKER_PIVOT_W + ROCKER_SEAT[1]
PUSHROD_L = math.hypot(S0_U - B0_U, S0_W - W_CAM)   # pushrod ball-to-ball length, fixed by the rest pose


def rocker_seat(rho):
    du, dw = ROCKER_SEAT
    c, s = math.cos(rho), math.sin(rho)
    return ROCKER_PIVOT_U + du * c - dw * s, ROCKER_PIVOT_W + du * s + dw * c


def h_from_rho(rho):
    """Lifter face distance from the cam axis for a given rocker angle (pushrod length is constant)."""
    su, sw = rocker_seat(rho)
    bu = su - math.sqrt(PUSHROD_L ** 2 - (sw - W_CAM) ** 2)
    return bu - U_CAM - LIFTER_LEN_FACE_TO_SOCKET


def valve_lift_from_rho(rho):
    return ROCKER_PAD_ARM * math.sin(rho)


def rho_from_lift(l):
    return math.asin(l / ROCKER_PAD_ARM)


def rho_from_h(h):
    """Forward kinematics: solve the rocker angle that satisfies the constant pushrod length."""
    lo, hi = -0.05, 0.8
    for _ in range(80):
        mid = 0.5 * (lo + hi)
        if h_from_rho(mid) < h:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)

# ---------------------------------------------------------------- cam design
def lift_curve(kind, phi_rel):
    """Design valve lift (mm) versus crank degrees from the peak."""
    d = VALVE_DURATION
    if abs(phi_rel) >= d / 2.0:
        return 0.0
    x = (phi_rel + d / 2.0) / d
    return VALVE_LIFT[kind] * 0.5 * (1.0 - math.cos(2.0 * math.pi * x))


def lobe_h(kind, eps_deg):
    """Lifter face position h(eps) as a function of the cam angle from the lobe centre.
    Obtained by inverting the real rocker/pushrod kinematics, so the cam, not a ratio, defines the valve lift."""
    phi_rel = -2.0 * eps_deg
    l = lift_curve(kind, phi_rel)
    if l <= 0.0:
        return CAM_RB
    return h_from_rho(rho_from_lift(l))


def lobe_psi(n, kind):
    """World angle of the lobe centre at phi = 0, so that peak lift happens at phi_fire + VALVE_PEAK."""
    phi_peak = phi_fire(n) + VALVE_PEAK[kind]
    return (cyl_bank(n) - phi_peak / 2.0) % 360.0


def lobe_polygon(kind, psi_deg, nseg=720):
    """Cam lobe outline (y,z) at phi=0 about the cam axis: envelope of a flat follower.
    P = h e + h' e_perp, with e the follower direction."""
    pts = []
    for i in range(nseg):
        eps = -180.0 + 360.0 * i / nseg
        e = eps * D2R
        h = lobe_h(kind, eps)
        d = 0.02
        hp = (lobe_h(kind, eps + d) - lobe_h(kind, eps - d)) / (2 * d * D2R)
        om = (psi_deg + eps) * D2R
        y = h * math.sin(om) + hp * math.cos(om)
        z = h * math.cos(om) - hp * math.sin(om)
        pts.append((y, z))
    return pts

# ---------------------------------------------------------------- full valve train state
def valvetrain_state(n, kind, phi):
    beta = cyl_bank(n)
    lam = lobe_psi(n, kind) + cam_angle(phi)
    eps = wrap180(beta - lam)
    h = lobe_h(kind, eps)                      # exact cam surface; lash is a gap in the geometry only
    rho = rho_from_h(h)
    su, sw = rocker_seat(rho)
    bu = U_CAM + h + LIFTER_LEN_FACE_TO_SOCKET
    return dict(eps=eps, h=h, rho=rho, lift=valve_lift_from_rho(rho),
                lifter_u=U_CAM + h + LASH, B=(bu, W_CAM), S=(su, sw))
