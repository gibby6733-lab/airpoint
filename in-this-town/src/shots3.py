"""Act 3: re-read everything, the wall, the run, the quiet, the name."""
from kit import *
from shots1 import writing, theo_gtr
from shots2 import LK, rn
@S("I sold it", 'office:F', *F('kid', 0, -.25, 180, 1.55, -8, y=.06), 32, .13, fx=[('hum', 0)])
def _(c, u, t): c.p('kid', 0, -.25, 180, y=.06, pad=False, tagon=False, expr='sad', head=(0, 4, 0)); c.gold((0, 1.2, -1.1), .5, 2.4)
@S("two winters ago.", 'street:snow', (.4, 1.35, 1.6), (-1.6, 1.0, -2.6), 38, .12, wide=True, fx=[('wind', 0)])
def _(c, u, t): c.fall('snow', (-3, 1.5, 0, 4, -5, 1.2), 240); c.p('kid', -1.3, -2.0 - .5 * t, 185, tagon=False, pad=False, **walk(t, 1.4, 16))
@S("One voice,", 'office:F', (-.95, 1.35, -.55), (.0, 1.12, -.62), 32, .14, fx=[('inhale', .05), ('shimmer', .1)])
def _(c, u, t): c.p('kid', 0, -.25, 180, y=.06, pad=False, tagon=False, expr='sad', talk=.55, head=(0, -4, 0)); c.jar(0, 1.0, -.92, 1.0, .5 + 1.3 * u, lid=False); c.wisp([(0, 1.12, -.46), (.02, 1.26, -.62), (0, 1.30, -.82), (0, 1.12, -.92)], 70, .018)
@S("for one hospital bill.", 'office:F', (.18, 1.62, -.30), (.0, 1.0, -.86), 26, .15, fx=[('stamp', .35)], roll=-1.5)
def _(c, u, t): c.add(sheet('billpaid' if t > .35 else 'bill', .27), T(0, 1.0, -.84) @ RY(6) @ RX(-89.5)); k = max(0, .35 - abs(t - .35)) * 1.2; c.light((.2, 1.7, -.5), 2, (.7, .82, 1.0), .4)
@S("That's why I carry", 'laundry', *F('kid', 0, -.1, 0, 1.55, -12, dy=-.16), 32, .13)
def _(c, u, t): writing(c, t, 0, -.1, 0, None, 'sad')
@S("a notepad.", 'laundry', (.16, 1.30, .98), (.02, .84, .30), 27, .15, fx=[('pencil', 0)])
def _(c, u, t): writing(c, t, 0, -.1, 0, 'Hi.', 'sad')
@S("That's why there's", 'laundry', *F('kid', 0, -.1, 0, 1.25, 8, dy=-.14), 31, .14)
def _(c, u, t): c.p('kid', 0, -.1, 0, expr='sad', look=(0, .1), head=(0, -2, 0))
@S("a red tag on my neck.", 'laundry', (.10, 1.00, .72), (.0, .845, .06), 25, .16, fx=[('tag', .05)])
def _(c, u, t): c.p('kid', 0, -.1, 0, expr='sad', RR=(-.10, .80 + .02 * ramp(t, .2, .6), .14))
@S("My brother never sold", 'office:T', *F('theo', -.3, -.15, 178, 1.6, -8, dy=-.14), 32, .13)
def _(c, u, t): c.p('theo', -.3, -.15, 178, expr='sad', look=(-.3, .2), head=(8, 4, 0)); c.gold((-.2, 1.5, -1.2), .6, 2.6)
@S("our sounds.", 'flat', (-.55, 1.24, -.90), (-.96, 1.05, -1.94), 28, .14, fx=[('whistle_kettle', 0)])
def _(c, u, t): c.add(kettle(), T(-.98, .92, -1.95) @ RY(12)); c.add([(ball(.02 + .012 * i, n=12), mat('#dfe6ec', kind=3, alpha=.18, rough=1), T(-.76 + .03 * i, 1.13 + .05 * i + .02 * np.sin(t * 5 + i), -1.9)) for i in range(6)])
@S("He was trading his.", 'office:F', (-1.05, 1.60, -.50), (-.12, 1.36, -.60), 34, .14, fx=[('inhale', 0), ('shimmer', .1)])
def _(c, u, t): c.p('theo', 0, -.15, 180, expr='soft', talk=.5, head=(0, 2, 0)); c.jar(-.02, 1.0, -.92, 1.0, .4 + 1.4 * u, lid=False); c.wisp([(0, 1.38, -.40), (.0, 1.48, -.60), (0, 1.40, -.85), (0, 1.12, -.92)], 80, .02)
@S("And a voice costs", 'office:T', (.30, 1.45, -.10), (.0, 1.13, -.92), 28, .15, fx=[('hum', 0)])
def _(c, u, t): c.jar(0, 1.0, -.92, 1.2, 1.9); [c.add(jarlite(T(x, 1.0, -1.02 + .05 * abs(x)), .7, .62)) for x in (-.62, -.44, -.27, .27, .44, .62)]
@S("a whole year", 'flat', (1.12, 1.62, -1.35), (1.35, 1.64, -2.28), 28, .14, fx=[('paper', 0)])
def _(c, u, t): pass
@S("of Fridays.", 'flat', (1.42, 1.58, -1.80), (1.38, 1.555, -2.28), 27, .14, fx=[('pencil', .1)], roll=1)
def _(c, u, t): pass
KEY = lambda M: [(torus(.022, .005, 24, 8), mat('#b9bfc7', metal=1, rough=.25), M @ RX(90)), (rbox(.010, .075, .006, .002), mat('#b9bfc7', metal=1, rough=.25), M @ T(0, -.057, 0)), (rbox(.022, .010, .006, .002), mat('#b9bfc7', metal=1, rough=.25), M @ T(.012, -.086, 0)), (rbox(.018, .010, .006, .002), mat('#b9bfc7', metal=1, rough=.25), M @ T(.010, -.070, 0))]
@S("He gave me the key.", 'laundry', (.55, 1.35, 1.0), (.0, .98, .10), 30, .15, fx=[('keys', .1)])
def _(c, u, t): c.p('theo', -.55, .1, 90, RR=(-.10, 1.02, .16), expr='soft', head=(0, 14, 0)); c.p('kid', .42, .1, -90, pad=False, RL=(.08, .90, .16) if False else None, RR=(.09, .90, .10), expr='sad', head=(0, -12, 0)); c.add(KEY(T(.0, 1.02, .16) @ RZ(8 * np.sin(t * 6)) @ S_(1.5)))
@S("I opened the door", 'laundry', (.75, 1.42, -.75), (.30, 1.08, -2.42), 34, .14, fx=[('lock', .1), ('creak', .3)])
def _(c, u, t): c.p('kid', .42, -1.72, 192, pad=False, RR=(.45, 1.02, -2.28), head=(0, -4, 0)); LK(c) if t < .45 else None
@S("behind the washing machines.", 'back', (.55, 1.35, -1.25), (-.25, 1.15, 1.6), 44, .11, fx=[('creak', 0)])
def _(c, u, t): c.p('kid', -.1, .45, 180, pad=False, expr='shock' if t > .7 else 'neutral', look=(0, -.4), head=(0, -8, 0)); c.add([(quad(3.0, 3.6), picture('laundry', (0, 1.5, -1.2), (0, 1.2, 2), 50, .6), T(0, 1.4, 2.2) @ RY(180))]); w = wood('#7a7773', '#5c5956', 4.4, rough=.8); c.add([(rbox(1.3, 2.9, .08, .01), w, T(x, 1.45, 1.75)) for x in (-1.15, 1.15)] + [(rbox(3.6, .85, .08, .01), w, T(0, 2.5, 1.75))])
@S("Red tags.", 'back', (-.10, 2.05, -1.02), (-.40, 1.86, -1.70), 27, .16, fx=[('tag', .0), ('tag', .1)])
def _(c, u, t): pass
@S("One for every Friday.", 'back', (.05, 1.42, 1.72), (.0, 1.42, -1.7), 47, .10, wide=True, fx=[('swell', 0)])
def wall(c, u, t): c.p('kid', .0, .10, 180, pad=False, head=(0, -10, 0))
def tcu(i, dx=.12, d=.42): x, y, z = tagpos(i); return (x + dx, y + .02, z + d), (x, y - .085, z)
@S("His whistle.", 'back', *tcu(0), 26, .15, fx=[('ghost_whistle', .1)], whip=-.25)
def _(c, u, t): pass
@S("His guitar.", 'back', *tcu(1, -.10), 26, .15, fx=[('strum', .1)], whip=-.25)
def _(c, u, t): pass
@S("His sneeze.", 'back', *tcu(2, .08), 26, .15, fx=[('sneeze', .1)], whip=-.25)
def _(c, u, t): pass
@S("The way he laughs", 'flat', *F('theo', .3, -.8, 6, 1.5, 6), 31, .14)
def _(c, u, t): c.p('theo', .3, -.8, 6, coat=False, expr='laugh', head=(0, -6 + 3 * np.sin(t * 16), 5), aL=(30, 10, 95), bob=.008 * np.sin(t * 16))
@S("at his own jokes.", 'back', *tcu(3, .10), 25, .15, fx=[('tag', .1)])
def _(c, u, t): pass
@S("I counted them", 'back', *F('kid', .45, -.75, 200, 1.15, -28, dy=-.10), 36, .13)
def _(c, u, t): x, y, z = tagpos(int(8 + t * 7) % 24); c.p('kid', .45, -.70, 200, pad=False, expr='cry', tears=.3, look=(.3 * np.sin(t * 6), -.3), RR=(.30, 1.25 + .06 * np.sin(t * 8), -1.05))
@S("twice.", 'back', (.65, 1.25, -.70), (.05, 1.30, -1.72), 36, .14, fx=[('pencil', 0)])
def _(c, u, t): c.p('kid', .72, -.95, 215, pad=False, RR=(.35, 1.22 - .25 * u, -1.40), head=(0, -4, 0))
@S("Fifty-one.", 'back', (.12, 1.32, .02), (.02, .90, -.42), 28, .15, fx=[('pencil', .1)])
def _(c, u, t): writing(c, t, 0, -.84, 0, '51', 'sad')
@S("A year has fifty-two.", 'back', *(lambda p: ((p[0] - .06, p[1] + .06, p[2] + .62), (p[0] - .05, p[1] - .02, p[2])))(tagpos(51)), 31, .17, fx=[('thud', .5)])
def _(c, u, t): pass
@S("I ran.", 'street:rain', (.25, .75, 3.7), (-.55, .98, .6), 38, .13, jolt=True, shake=2, fx=[('rain', 0), ('run', 0)])
def _(c, u, t): rn(c, -.2, 1.4, 320); c.p('kid', -.5, .2 + 1.6 * t, 8, pad=False, expr='cry', lean=(0, 12, 0), **walk(t, 3.4, 42))
@S("The brightest jar", 'office:F', (.2, 1.55, .6), (HERO[0], 1.62, -2.42), 34, .16, fx=[('door_bang', 0)])
def _(c, u, t): pass
@S("was gone from the shelf.", 'office:F', (HERO[0] + .18, 1.70, -1.55), (HERO[0], 1.62, -2.42), 30, .16)
def _(c, u, t): pass
SY = -.60 * 1.03 + .06
def sit(c, t, yaw=180, z=-13.72, x=-.25, **k): return c.p('theo', x, z, yaw, y=SY, lL=(84, 4, 74 + 5 * np.sin(t * 1.7)), lR=(84, 4, 78 - 5 * np.sin(t * 1.7)), tagon=True, **k)
@S("My brother was sitting", 'dock:dawn', (-.5, 1.95, -7.2), (.05, .85, -13.6), 38, .11, wide=True, fx=[('water', 0), ('gulls', .2)])
def _(c, u, t): sit(c, t); c.jar(.15, 0, -13.6, .95, 1.5)
@S("at the end of the dock.", 'dock:dawn', (1.35, 1.05, -12.2), (-.15, .62, -13.75), 34, .13, fx=[('water', 0)])
def _(c, u, t): sit(c, t, head=(-34 * ramp(t, .4, 1.1), 0, 0), expr='soft'); c.jar(.15, 0, -13.6, .95, 1.5)
TF = lambda d, a, dy=-.10: F('theo', -.25, -13.72, 90, d, a, y=SY, dy=dy)
def sit2(c, t, **k): return sit(c, t, 180, head=(-72, 2, 0), lean=(-14, 0, 0), **k)
@S("He opened his mouth.", 'dock:dawn', *TF(1.45, -4), 31, .13)
def _(c, u, t): sit2(c, t, expr='soft', talk=.75 * ramp(t, .35, .8))
@S("Nothing came out.", 'dock:dawn', *TF(1.15, 4, -.07), 31, .13, fx=[('silence', 0)])
def _(c, u, t): sit2(c, t, expr='sad', talk=.55 * (1 - ramp(t, .5, 1.0)), tears=.5 * ramp(t, .5, 1.4))
@S("The last red tag", 'dock:dawn', (.42, .72, -14.42), (-.25, .555, -13.88), 26, .16, fx=[('tag', .05)])
def _(c, u, t): sit(c, t, head=(-20, -4, 0), expr='sad')
@S("was around his neck.", 'dock:dawn', *TF(1.9, 8, -.22), 34, .13)
def _(c, u, t): sit2(c, t, expr='soft', tears=.5)
KP = (.42, -13.05); KY = -.33
def both(c, t, jy=.62, glow=1.7, lid=True, ke='cry', te='soft', kt=.5, tt=.5, talk=0, tagk=True, jx=.10, **k):
    a = -138; c.p('theo', -.30, -13.45, 48, y=-.36, lL=(88, 6, 88), lR=(30, 6, 118), tagon=True, expr=te, tears=tt, RL=(jx - .10, jy + .06, -13.16), RR=(jx - .16, jy + .02, -13.12), head=(6, 10, 0)); c.p('kid', .46, -12.95, 238, y=0, pad=False, tagon=tagk, expr=ke, tears=kt, talk=talk, RR=(jx + .09, jy + .05, -13.02), RL=(jx + .12, jy + .04, -13.18), head=(0, 12, 0), **k); c.jar(jx, jy, -13.12, .95, glow, lid)
@S("He put the jar", 'dock:dawn', (1.15, 1.22, -14.45), (.06, .78, -13.14), 34, .14, fx=[('glass', .3)])
def _(c, u, t): both(c, t, .62 + .05 * u)
@S("in my hands.", 'dock:dawn', (.35, 1.12, -13.95), (.10, .76, -13.12), 28, .15)
def _(c, u, t): both(c, t, .66)
KF = lambda d, a, dy=-.10: F('kid', .46, -12.95, 238, d, a, dy=dy)
def kidjar(c, t, lid=True, glow=1.8, **k):
    M = T(.46, 0, -12.95) @ RY(238); p = lm(M, 0, .70, .36); c.jar(*p, .95, glow, lid); return c.p('kid', .46, -12.95, 238, pad=False, RR=lm(M, -.10, .76, .33), RL=lm(M, .10, .76, .33), **k)
@S("It was warm.", 'dock:dawn', *KF(1.6, 6, -.16), 32, .13, fx=[('hum', 0)])
def _(c, u, t): kidjar(c, t, expr='cry', tears=.5, head=(0, 14, 0), look=(0, .5))
@S("I hadn't made a sound", 'dock:dawn', *KF(1.3, -8), 31, .13)
def _(c, u, t): kidjar(c, t, expr='sad', tears=.7, head=(0, 4, 0), look=(0, .1))
@S("in two years.", 'dock:dawn', (-1.0, 1.45, -10.2), (.10, .85, -13.2), 34, .12, wide=True, fx=[('water', 0)])
def _(c, u, t): both(c, t, .66)
@S("I only needed", 'dock:dawn', (-.42, 1.25, -13.75), lm(T(.46, 0, -12.95) @ RY(238), 0, .82, .34), 28, .14)
def _(c, u, t): kidjar(c, t, expr='sad', tears=.7, head=(0, 14, 0), look=(0, .5))
@S("one word.", 'dock:dawn', *KF(1.15, 4, -.08), 30, .14, fx=[('inhale', .3)])
def _(c, u, t): kidjar(c, t, expr='soft', tears=.8, look=(0, 0))
@S("I opened the lid.", 'dock:dawn', *KF(1.9, 14, -.18), 35, .14, fx=[('lid', .1), ('shimmer', .5)])
def _(c, u, t): k = ramp(t, .5, 1.6); M = T(.46, 0, -12.95) @ RY(238); f = lambda *a: lm(M, *a); kidjar(c, t, lid=t < .5, glow=2.0 * (1 - .55 * k), expr='shock' if .6 < t < 1.3 else 'soft', tears=.8, head=(0, 10 - 12 * k, 0), look=(0, .4 - .5 * k)); t > .5 and c.wisp([f(0, .92, .36), f(.16, 1.18, .42), f(-.14, 1.32, .38), f(0, 1.05, .24)], 110, .035, upto=k, r=.013); c.gold(f(0, 1.1, .5), .7 * k, 2.2)
@S("Theo.", 'dock:dawn', *KF(1.08, 0, -.06), 31, .13, fx=[('theo_chime', .1)])
def end(c, u, t): k = np.sin(np.pi * np.clip(t / .72, 0, 1)); kidjar(c, t, lid=False, glow=.35, expr='smile' if t > .75 else 'soft', tears=1.0, talk=float(.85 * k), tagon=False, look=(0, 0)); c.gold((.2, 1.1, -13.4), .35, 2.4)
def reply(c, u, t): sit2(c, t, expr='cry' if t < .5 else 'laugh', tears=1.0); c.gold((.6, .7, -13.3), .35, 2.4)
def last(c, u, t): both(c, t, .62, .35, False, 'smile', 'smile', 1., 1., tagk=False); c.wisp([(.1, .9, -13.12), (.5, 1.5, -13.3), (-.4, 2.1, -13.6), (.3, 2.8, -13.9)], 90, .08, r=.014)
def _k(e, l, **k): return dict(eye=np.array(e, float), look=np.array(l, float), jolt=False, **k)
end.after = [(1.05, _k(*TF(1.35, 2, -.10), fov=31, fx=[], f=reply)), (1.25, _k((-1.05, 1.7, -9.8), (.10, .95, -13.3), fov=34, fx=[('water', 0)], f=last, wide=True))]
