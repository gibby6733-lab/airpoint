import { useEffect, useState } from "react";
import { Activity, Clapperboard, Film, Mic, Play, Plus, Save, Server, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { api, post, put } from "./api";

type Tab = "diagnostics" | "episode" | "timeline" | "produce" | "outputs";
const Card = ({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) => (
  <section className="rounded-xl border border-stone-800 bg-stone-900/70 p-4"><h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-amber-400">{icon}{title}</h2>{children}</section>);
const Pill = ({ ok, text }: { ok: boolean | null; text: string }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${ok === null ? "bg-stone-700" : ok ? "bg-emerald-900 text-emerald-200" : "bg-rose-900 text-rose-200"}`}>
    {ok === null ? <AlertTriangle size={12} /> : ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}{text}</span>);

function Diagnostics() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { api("/api/diagnostics").then(setD).catch((e) => setErr(String(e))); }, []);
  if (err) return <p className="text-rose-400">{err}</p>; if (!d) return <p>Probing hardware…</p>;
  const rows: [string, any][] = [["OS", d.os], ["CPU", `${d.cpu_model ?? "unknown"} × ${d.cpu_count}`], ["RAM", `${d.ram_gb ?? "unknown"} GB`], ["Disk free", `${d.disk_free_gb} GB`], ["GPU", d.gpu_detected ? d.gpus.join(", ") : "none detected"],
    ["Python", d.python], ["Node", d.node ?? "missing"], ["FFmpeg", d.ffmpeg ? `${d.ffmpeg.version.split(" ")[2]} (libass ${d.ffmpeg.libass ? "yes" : "NO"})` : "missing"],
    ["Blender", d.blender.mode === "none" ? "not found" : `${d.blender.version} via ${d.blender.mode}`], ["Cycles GPU", d.blender_render_devices?.gpu_rendering_available ? d.blender_render_devices.cycles_devices.join(", ") : "none"]];
  return (<div className="grid gap-4 md:grid-cols-2">
    <Card title="Machine" icon={<Server size={16} />}><dl className="space-y-1 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-stone-400">{k}</dt><dd className="text-right">{String(v)}</dd></div>)}</dl></Card>
    <Card title="ElevenLabs & advice" icon={<Mic size={16} />}>
      <div className="mb-3 flex flex-wrap gap-2"><Pill ok={d.elevenlabs.key_present} text="API key" /><Pill ok={d.elevenlabs.voice_id_present} text="voice id" /><Pill ok={d.elevenlabs.paid_calls_approved ? true : null} text={d.elevenlabs.paid_calls_approved ? "paid calls approved" : "paid calls NOT approved"} /></div>
      <ul className="list-disc space-y-1 pl-5 text-sm text-amber-200">{d.advice.map((a: string) => <li key={a}>{a}</li>)}</ul></Card></div>);
}

function EpisodeEditor({ eid, onChange }: { eid: string; onChange: () => void }) {
  const [data, setData] = useState<any>(null); const [issues, setIssues] = useState<any[]>([]); const [msg, setMsg] = useState("");
  const load = () => api(`/api/episodes/${eid}`).then(setData).catch((e) => setMsg(String(e)));
  useEffect(() => { load(); }, [eid]);
  if (!data) return <p>{msg || "Loading…"}</p>;
  const setLine = (i: number, text: string) => { const n = structuredClone(data); n.narration.lines[i].text = text; setData(n); };
  const save = async () => { try { await put(`/api/episodes/${eid}`, data); setMsg("Saved."); setIssues(await post(`/api/episodes/${eid}/validate`)); onChange(); } catch (e) { setMsg(String(e)); } };
  return (<div className="space-y-4">
    <Card title={`${data.episode.title} — ${data.episode.scenes.length} scenes`} icon={<Clapperboard size={16} />}>
      <p className="mb-3 text-sm text-stone-400">{data.episode.logline}</p>
      <div className="space-y-2">{data.narration.lines.map((l: any, i: number) => (
        <label key={l.id} className="block text-xs text-stone-400">{l.id} · scene {l.scene}{data.narration.draft_completion.includes(l.id) && <span className="ml-2 rounded bg-amber-900 px-1 text-amber-200">drafted completion</span>}
          <textarea className="mt-1 w-full rounded border border-stone-700 bg-stone-950 p-2 text-sm text-stone-100" rows={2} value={l.text} onChange={(e) => setLine(i, e.target.value)} /></label>))}</div>
      <div className="mt-3 flex items-center gap-3"><button onClick={save} className="flex items-center gap-1 rounded bg-amber-600 px-3 py-1.5 text-sm font-medium text-black hover:bg-amber-500"><Save size={14} />Save &amp; validate</button><span className="text-sm text-stone-400">{msg}</span></div></Card>
    <Card title="Scenes">{data.episode.scenes.map((s: any) => <div key={s.id} className="border-t border-stone-800 py-2 text-sm"><b>{s.id}</b> {s.title} <span className="text-stone-500">· {s.environment} · {s.lighting.join(" → ")} · {s.cast.map((c: any) => c.character).join(", ")}</span></div>)}</Card>
    {issues.length > 0 && <Card title="Validation">{issues.map((i, k) => <p key={k} className={i.level === "error" ? "text-rose-400" : "text-amber-300"}>[{i.scene}] {i.msg}</p>)}</Card>}
  </div>);
}

function Timeline({ eid }: { eid: string }) {
  const [t, setT] = useState<any>(null); useEffect(() => { api(`/api/episodes/${eid}/timeline`).then(setT); }, [eid]); if (!t) return <p>Computing…</p>;
  const tl = t.timeline; const colors = ["bg-amber-600", "bg-sky-600", "bg-emerald-600", "bg-rose-600", "bg-violet-600"];
  return (<Card title={`Timeline — ${tl.total_seconds.toFixed(1)} s @ ${tl.fps} fps`} icon={<Activity size={16} />}>
    {t.narration.scratch && <p className="mb-3 rounded bg-amber-950 p-2 text-sm text-amber-200">Narration timing is estimated from text (scratch). Real timings arrive with ElevenLabs audio.</p>}
    {tl.warnings.map((w: string) => <p key={w} className="text-rose-400">{w}</p>)}
    <div className="flex h-10 w-full overflow-hidden rounded">{tl.scenes.map((s: any, i: number) => <div key={s.id} title={`${s.id} ${s.duration}s`} style={{ width: `${(s.duration / tl.total_seconds) * 100}%` }} className={`${colors[i % 5]} flex items-center justify-center text-xs font-bold text-black`}>{s.id}</div>)}</div>
    <table className="mt-4 w-full text-sm"><thead className="text-left text-stone-400"><tr><th>Scene</th><th>Start</th><th>Duration</th><th>Frames</th></tr></thead><tbody>{tl.scenes.map((s: any) => <tr key={s.id} className="border-t border-stone-800"><td>{s.id}</td><td>{s.start.toFixed(2)}s</td><td>{s.duration.toFixed(2)}s</td><td>{s.frames}</td></tr>)}</tbody></table></Card>);
}

function Produce({ eid }: { eid: string }) {
  const [mode, setMode] = useState("draft"); const [paid, setPaid] = useState(false); const [job, setJob] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { if (!job || ["done", "failed"].includes(job.status)) return; const t = setInterval(() => api(`/api/jobs/${job.id}`).then(setJob), 2500); return () => clearInterval(t); }, [job]);
  const start = async () => { setErr(""); try { const { job: id } = await post(`/api/episodes/${eid}/produce`, { mode, approve_paid: paid }); setJob(await api(`/api/jobs/${id}`)); } catch (e) { setErr(String(e)); } };
  return (<Card title="Produce" icon={<Play size={16} />}>
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded border border-stone-700 bg-stone-950 p-1.5"><option value="draft">draft (270×480, 10 fps, upscaled)</option><option value="preview">preview</option><option value="final">final (1080×1920, 30 fps — needs a fast machine)</option></select>
      <label className="flex items-center gap-2"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />Approve paid ElevenLabs calls</label>
      <button onClick={start} className="rounded bg-amber-600 px-3 py-1.5 font-medium text-black hover:bg-amber-500">Start production</button></div>
    <p className="mt-2 text-xs text-stone-500">Paid calls also need ELEVENLABS_API_KEY and a voice id in .env. Without both, a silent scratch narration is used and flagged.</p>
    {err && <p className="mt-2 text-rose-400">{err}</p>}
    {job && <div className="mt-4"><Pill ok={job.status === "done" ? true : job.status === "failed" ? false : null} text={job.status} />{job.error && <p className="text-rose-400">{job.error}</p>}
      <pre className="mt-2 max-h-80 overflow-auto rounded bg-black p-2 text-xs text-stone-300">{job.log.join("\n")}</pre></div>}</Card>);
}

function Outputs({ eid }: { eid: string }) {
  const [o, setO] = useState<any>(null); useEffect(() => { api(`/api/episodes/${eid}/outputs`).then(setO); }, [eid]); if (!o) return <p>Loading…</p>;
  const has = (n: string) => o.files.find((f: any) => f.name === n);
  return (<div className="space-y-4"><Card title="Preview" icon={<Film size={16} />}>
    {has("draft.mp4") ? <video src={has("draft.mp4").url} controls className="mx-auto max-h-[70vh] rounded" /> : <p className="text-stone-400">No video yet — run a production.</p>}
    {o.report && <p className="mt-2 text-xs text-amber-300">{o.report.warnings?.slice(0, 3).join(" · ")}</p>}</Card>
    <Card title="Files"><ul className="grid gap-1 text-sm md:grid-cols-2">{o.files.map((f: any) => <li key={f.name}><a className="text-amber-300 underline" href={f.url} target="_blank">{f.name}</a> <span className="text-stone-500">{(f.bytes / 1024).toFixed(0)} KB</span></li>)}</ul></Card></div>);
}

export default function App() {
  const [tab, setTab] = useState<Tab>("diagnostics"); const [eps, setEps] = useState<any[]>([]); const [eid, setEid] = useState("episode-001"); const [title, setTitle] = useState("");
  const refresh = () => api("/api/episodes").then(setEps).catch(() => {}); useEffect(() => { refresh(); }, []);
  const create = async () => { if (!title) return; const r = await post("/api/episodes", { title }); setTitle(""); await refresh(); setEid(r.id); setTab("episode"); };
  const tabs: [Tab, string][] = [["diagnostics", "Diagnostics"], ["episode", "Episode"], ["timeline", "Timeline"], ["produce", "Produce"], ["outputs", "Outputs"]];
  return (<div className="mx-auto max-w-5xl p-6"><header className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <h1 className="text-2xl font-bold text-amber-400">🐱 Milo Animation Studio</h1>
    <div className="flex items-center gap-2 text-sm"><select value={eid} onChange={(e) => setEid(e.target.value)} className="rounded border border-stone-700 bg-stone-900 p-1.5">{eps.map((e) => <option key={e.id} value={e.id}>{e.id} — {e.title}</option>)}</select>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New episode title" className="rounded border border-stone-700 bg-stone-900 p-1.5" /><button onClick={create} className="rounded bg-stone-700 p-1.5"><Plus size={16} /></button></div></header>
    <nav className="mb-6 flex gap-1 border-b border-stone-800">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 text-sm ${tab === k ? "border-b-2 border-amber-500 text-amber-400" : "text-stone-400 hover:text-stone-200"}`}>{l}</button>)}</nav>
    {tab === "diagnostics" && <Diagnostics />}{tab === "episode" && <EpisodeEditor eid={eid} onChange={refresh} />}{tab === "timeline" && <Timeline eid={eid} />}{tab === "produce" && <Produce eid={eid} />}{tab === "outputs" && <Outputs eid={eid} />}</div>);
}
