// Long-form intro / story cards / outro (1280x720, 30fps). Blue sunburst brand style, animated.
import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Person, Lights } from "../style/kit";
import { Glow, Dust } from "../style/props";
import { Box, Cyl, Ball } from "../style/toon";
import { Eiffel, BigSafe, Portrait, TelegraphKey, Pole, Dollar, TopHat, Gavel } from "../style/paris";
import { Rathaus } from "../style/berlin";
import { Look } from "../style/puppet";

const FPS = 30;
const host: Look = { skin: "#fbe3c8", body: "#2a2f45", outfit: "suit", shirt: "#ffffff", tie: "#d4202c", hair: "swept", hairColor: "#e8b04a", glasses: true, badge: "#ffc928", shoe: "#0b0d1a" };
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pop = (f: number, a: number, d = 14) => Easing.out(Easing.back(2.2))(clamp((f - a) / d));
const ease = (f: number, a: number, d = 14) => Easing.out(Easing.cubic)(clamp((f - a) / d));
const FONT = "Inter, Arial, sans-serif";
const stroke = (px: number, col = "#07153f"): React.CSSProperties => ({ WebkitTextStroke: `${px}px ${col}`, paintOrder: "stroke fill" });

const Bg: React.FC<{ f: number; dark?: number }> = ({ f, dark = 0 }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #2f6fe0 0%, #153a8f 48%, #07153f 100%)" }}>
    <div style={{ position: "absolute", left: "-50%", top: "-50%", width: "200%", height: "200%", transform: `rotate(${f * 0.35}deg)`, background: "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.07) 0deg 7deg, rgba(255,255,255,0) 7deg 14deg)" }} />
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(7,21,63,0) 45%, rgba(7,21,63,${0.5 + dark}) 100%)` }} />
  </AbsoluteFill>
);
const Streaks: React.FC<{ f: number }> = ({ f }) => (<>{[0, 1, 2, 3, 4].map((i) => { const x = ((f * (14 + i * 5) + i * 330) % 1500) - 200; return <div key={i} style={{ position: "absolute", top: 90 + i * 130, left: x, width: 260 + i * 40, height: 5, borderRadius: 4, background: "rgba(255,255,255,.18)" }} />; })}</>);
const Stage3D: React.FC<{ w?: number; h?: number; children: React.ReactNode; cam?: [number, number, number]; look?: [number, number, number]; style?: React.CSSProperties }> = ({ w = 1280, h = 720, children, cam = [0, 2.2, 9], look = [0, 2, 0], style }) => {
  const C = () => null; void C;
  return (<div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, ...style }}>
    <ThreeCanvas width={w} height={h} camera={{ fov: 38, position: cam, near: 0.1, far: 100 }} gl={{ antialias: true, alpha: true }} onCreated={({ camera, gl }) => { camera.lookAt(...look); gl.setClearColor(0x000000, 0); }}>
      <Lights warm="#fff2d8" />{children}
    </ThreeCanvas></div>);
};

// ---------- story cards ----------
type PropKey = "eiffel" | "rathaus" | "safe" | "portrait" | "telegraph" | "money" | "forger";
const PropView: React.FC<{ k: PropKey; f: number }> = ({ k, f }) => {
  const sc = pop(f, 6, 18), spin = Math.sin(f / 22) * 0.45, bob = Math.sin(f / 15) * 0.08;
  const G = (inner: React.ReactNode, s = 1, y = 0) => <group position={[0, y + bob, 0]} rotation={[0, spin, 0]} scale={sc * s}>{inner}</group>;
  switch (k) {
    case "eiffel": return G(<Eiffel p={[0, 0, 0]} s={1.0} />, 0.36, 0);
    case "rathaus": return G(<Rathaus p={[0, 0, 0]} t={f / FPS} />, 0.27, 0.1);
    case "safe": return G(<BigSafe p={[0, 0, 0]} s={1} door={clamp((f - 40) / 30) * 1.4} t={f / FPS} />, 0.55, 0.2);
    case "portrait": return G(<Portrait p={[0, 3, 0]} s={[2.6, 3.4]} glow={1} name="CARNEGIE" />, 0.55, -0.3);
    case "telegraph": return G(<><Pole p={[-2.2, 0, 0]} h={5} wire={0} /><TelegraphKey p={[1, 0.2, 0]} s={1.6} press={Math.max(0, Math.sin(f / 4))} /></>, 0.55, 0);
    case "money": return G(<><Dollar p={[-1.6, 1.8 + Math.sin(f / 9) * 0.15, 0]} s={1.5} /><Dollar p={[0.2, 2.8 + Math.sin(f / 11) * 0.15, 0]} s={1.9} /><Dollar p={[1.9, 1.6 + Math.sin(f / 8) * 0.15, 0]} s={1.4} /></>, 0.7, -0.4);
    case "forger": return G(<Portrait p={[0, 3, 0]} s={[2.6, 3.4]} glow={1} name="VERMEER?" />, 0.55, -0.3);
  }
};
export const StoryCard: React.FC<{ n: number; l1: string; l2: string; sub: string; k: PropKey; dur: number }> = ({ n, l1, l2, sub, k, dur }) => {
  const f = useCurrentFrame();
  const out = ease(f, dur - 9, 9), exit = 1 - out;
  const badge = pop(f, 2, 14), w1 = pop(f, 10, 14), w2 = pop(f, 18, 14), sb = ease(f, 30, 16);
  const SZ = Math.min(96, Math.round(1150 / (Math.max(l1.length, l2.length) * 0.64)));
  const txt = (size: number): React.CSSProperties => ({ fontFamily: FONT, fontWeight: 900, fontStyle: "italic", fontSize: size, lineHeight: 0.98, color: "#fff", ...stroke(size * 0.11), textShadow: "0 8px 0 #07153f" });
  return (
    <AbsoluteFill style={{ opacity: exit * 0 + (1 - 0.0 * out), transform: `scale(${1 + out * 0.06})`, background: "#07153f" }}>
      <Bg f={f} /><Streaks f={f} />
      <div style={{ position: "absolute", left: 50, top: 34, transform: `translateX(${(1 - badge) * -420}px) rotate(-3deg)` }}>
        <div style={{ display: "inline-block", background: "#ffc928", color: "#14101a", fontFamily: FONT, fontWeight: 900, fontSize: 38, padding: "6px 24px", borderRadius: 12, border: "5px solid #14101a", boxShadow: "0 7px 0 rgba(0,0,0,.45)" }}>STORY {n} <span style={{ opacity: 0.6 }}>/ 7</span></div>
      </div>
      <div style={{ position: "absolute", left: 50, top: 100, whiteSpace: "nowrap", transform: `translateX(${(1 - w1) * -900}px) rotate(-2deg)`, ...txt(SZ) }}>{l1}</div>
      <div style={{ position: "absolute", left: 50, top: 100 + SZ * 1.02, whiteSpace: "nowrap", transform: `translateX(${(1 - w2) * 900}px) rotate(-2deg)`, ...txt(SZ), color: "#ffc928" }}>{l2}</div>
      <div style={{ position: "absolute", left: 56, top: 100 + SZ * 2.15, overflow: "hidden", width: 700 * sb, whiteSpace: "nowrap" }}><div style={{ display: "inline-block", fontFamily: FONT, fontWeight: 800, fontSize: 34, color: "#fff", background: "rgba(7,21,63,.8)", padding: "8px 26px", borderRadius: 40, letterSpacing: 2 }}>{sub}</div></div>
      <Stage3D cam={[0, 3.2, 9.5]} look={[0, 3.0, 0]}>
        <Glow p={[3.6, 1.6, -2]} r={4.2} color="rgba(255,235,150,1)" o={0.5} />
        <group position={[3.6, 0, 0]}><PropView k={k} f={f} /></group>
        <group position={[-4.3, 0, 0]} scale={pop(f, 4, 16)}><Person p={[0, 0, 0]} h={2.9} look={host} f={f} pose={{ mood: "grin", arms: "point", lookX: 0.3 }} /></group>
        <Dust t={f / FPS} area={[10, 5, 3]} />
      </Stage3D>
      <AbsoluteFill style={{ background: "#07153f", opacity: out }} />
    </AbsoluteFill>
  );
};

// ---------- intro (narrated, 20.6 s) ----------
const Huge: React.FC<{ children: React.ReactNode; size: number; color?: string; f: number; a: number; from?: number; style?: React.CSSProperties }> = ({ children, size, color = "#fff", f, a, from = 0, style }) => {
  const p = pop(f, a, 12), o = clamp((f - a) / 3);
  return <div style={{ fontFamily: FONT, fontWeight: 900, fontStyle: "italic", fontSize: size, lineHeight: 0.95, color, ...stroke(size * 0.11), textShadow: "0 8px 0 #07153f", textAlign: "center", opacity: o, transform: `translateY(${(1 - p) * 120 * (from || 1)}px) scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -6}deg)`, ...style }}>{children}</div>;
};
export const LongIntro: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const seg = t < 5.9 ? 0 : t < 8.1 ? 1 : t < 10.4 ? 2 : t < 13.1 ? 3 : t < 16.9 ? 4 : 5;
  const lf = (a: number) => f - Math.round(a * FPS);
  const hostIn = pop(f, 0, 16);
  const fadeOut = ease(f, 20.2 * FPS, 10);
  return (
    <AbsoluteFill style={{ background: "#07153f" }}>
      <Bg f={f} /><Streaks f={f} />
      {seg === 0 && <>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150 }}>
          <Huge f={lf(0)} a={0} size={130} style={{ whiteSpace: "nowrap" }}><span style={{ color: "#ffc928" }}>7</span> CON MEN</Huge>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 290, opacity: t > 1.5 ? 1 : 0 }}>
          <Huge f={lf(1.55)} a={0} size={100} style={{ whiteSpace: "nowrap" }}><span style={{ color: "#ffc928" }}>7</span> IMPOSSIBLE SCHEMES</Huge>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 430, opacity: t > 3.85 ? 1 : 0 }}>
          <Huge f={lf(3.85)} a={0} size={84} color="#ffc928" style={{ whiteSpace: "nowrap" }}>1 WEEK OF TRUE STORIES</Huge>
        </div>
      </>}
      {seg === 1 && <Stage3D><Glow p={[0, 3, -2]} r={6} color="rgba(255,235,150,1)" o={0.5} /><group scale={pop(lf(5.9), 0, 16) * 0.38} position={[0, -0.6, 0]} rotation={[0, Math.sin(lf(5.9) / 25) * 0.4, 0]}><Eiffel p={[0, 0, 0]} s={1} /></group></Stage3D>}
      {seg === 2 && <Stage3D cam={[0, 2.4, 10]}><Glow p={[0, 3, -2]} r={6} color="rgba(255,235,150,1)" o={0.5} /><group scale={pop(lf(8.1), 0, 16) * 0.42} position={[0, 0.3, 0]} rotation={[0, Math.sin(lf(8.1) / 25) * 0.4, 0]}><Rathaus p={[0, 0, 0]} t={t} /></group></Stage3D>}
      {seg === 3 && <Stage3D><Glow p={[0, 3, -2]} r={6} color="rgba(255,235,150,1)" o={0.5} /><group scale={pop(lf(10.4), 0, 16) * 0.6} position={[0, -0.2, 0]} rotation={[0, Math.sin(lf(10.4) / 25) * 0.4, 0]}><Portrait p={[0, 3, 0]} s={[2.6, 3.4]} glow={1} name="FOOLED GÖRING" /></group></Stage3D>}
      {(seg === 1 || seg === 2 || seg === 3) && <div style={{ position: "absolute", left: 0, right: 0, bottom: 40 }}><Huge f={lf([5.9, 8.1, 10.4][seg - 1])} a={4} size={54} style={{ padding: "0 20px", whiteSpace: "nowrap" }}>{["THE MAN WHO SOLD THE EIFFEL TOWER", "THE SHOEMAKER WHO TOOK A TOWN HALL", "THE FORGER WHO FOOLED A NAZI LEADER"][seg - 1]}</Huge></div>}
      {seg === 4 && <>
        <div style={{ position: "absolute", left: 0, right: 0, top: 120 }}><Huge f={lf(13.1)} a={0} size={86} color="#ffc928">EVERY STORY ENDS<br />WITH ONE QUESTION</Huge></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 380 }}><Huge f={lf(14.5)} a={0} size={118}>WHAT WOULD<br />YOU HAVE DONE?</Huge></div>
        <div style={{ position: "absolute", right: 90, top: 60, fontFamily: FONT, fontWeight: 900, fontSize: 260, color: "#ffc928", ...stroke(26), transform: `rotate(${12 + Math.sin(f / 7) * 6}deg) scale(${pop(lf(15.4), 0, 12)})` }}>?</div>
      </>}
      {seg === 5 && <>
        <Stage3D cam={[0, 2.4, 8]} look={[0, 2.2, 0]}>
          <Glow p={[0, 2.5, -2]} r={6} color="rgba(255,235,150,1)" o={0.55} />
          <group position={[-3.7, 0, 0]} scale={hostIn}><Person p={[0, 0, 0]} h={4.6} look={host} f={f} pose={{ mood: "grin", arms: "point", lookX: 0.2 }} /></group>
          <Dust t={t} area={[8, 5, 3]} />
        </Stage3D>
        <div style={{ position: "absolute", right: 40, width: 760, top: 190 }}>
          <Huge f={lf(16.85)} a={0} size={64} color="#fff">WELCOME TO</Huge>
          <Huge f={lf(17.4)} a={0} size={118} color="#ffc928" style={{ marginTop: 6 }}>YOUR MOVE</Huge>
          <Huge f={lf(17.9)} a={0} size={118}>STUDIOS</Huge>
        </div>
        <div style={{ position: "absolute", right: 40, width: 760, top: 560, textAlign: "center", opacity: ease(lf(18.9), 0, 10) }}><span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 54, color: "#fff", ...stroke(7) }}>LET'S BEGIN</span></div>
      </>}
      <AbsoluteFill style={{ background: "#07153f", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};

// ---------- outro (4 s narration + hold) ----------
export const LongOutro: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const lf = (a: number) => f - Math.round(a * FPS);
  const bell = Math.sin(f / 3) * 14 * clamp((f - 2.4 * FPS) / 10);
  return (
    <AbsoluteFill style={{ background: "#07153f" }}>
      <Bg f={f} /><Streaks f={f} />
      <Stage3D cam={[0, 2.4, 8]} look={[0, 2.2, 0]}>
        <Glow p={[0, 2.5, -2]} r={6} color="rgba(255,235,150,1)" o={0.5} />
        <group position={[-3.8, 0, 0]} scale={pop(f, 0, 14)}><Person p={[0, 0, 0]} h={4.6} look={host} f={f} pose={{ mood: "grin", arms: t > 2.2 ? "point" : "shrug", lookX: 0.2 }} /></group>
        <Dust t={t} area={[8, 5, 3]} />
      </Stage3D>
      <div style={{ position: "absolute", right: 30, width: 780, top: 120 }}>
        <Huge f={lf(0)} a={0} size={86}>WHICH MOVE</Huge>
        <Huge f={lf(0.35)} a={0} size={86} color="#ffc928">WOULD YOU</Huge>
        <Huge f={lf(0.7)} a={0} size={86}>HAVE MADE?</Huge>
      </div>
      <div style={{ position: "absolute", right: 70, top: 470, transform: `scale(${pop(lf(1.8), 0, 14)})`, display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ background: "#e62117", color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 60, padding: "10px 40px", borderRadius: 18, border: "6px solid #07153f", boxShadow: "0 8px 0 rgba(0,0,0,.45)" }}>SUBSCRIBE</div>
        <div style={{ fontSize: 76, transform: `rotate(${bell}deg)` }}>🔔</div>
      </div>
    </AbsoluteFill>
  );
};
export const CARDS: { n: number; l1: string; l2: string; sub: string; k: PropKey; dur: number }[] = [
  { n: 1, l1: "THE MAN WHO SOLD", l2: "THE EIFFEL TOWER", sub: "PARIS · 1925", k: "eiffel", dur: 129 },
  { n: 2, l1: "THE CAPTAIN", l2: "OF KÖPENICK", sub: "BERLIN · 1906", k: "rathaus", dur: 117 },
  { n: 3, l1: "THE SAFE", l2: "FULL OF NOTHING", sub: "PARIS · 1902", k: "safe", dur: 124 },
  { n: 4, l1: "CARNEGIE’S", l2: "SECRET DAUGHTER", sub: "NEW YORK · 1897", k: "portrait", dur: 127 },
  { n: 5, l1: "THE TELEGRAPH OFFICE", l2: "WITH NO WIRES", sub: "SKAGWAY · 1898", k: "telegraph", dur: 143 },
  { n: 6, l1: "THE MAN WHO PRINTED", l2: "REAL MONEY", sub: "LONDON · 1925", k: "money", dur: 134 },
  { n: 7, l1: "THE FORGER WHO", l2: "FOOLED GÖRING", sub: "AMSTERDAM · 1945", k: "forger", dur: 129 },
];
void Box; void Cyl; void Ball; void TopHat; void Gavel;
