"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import s from "./sc.module.css";

const PLATFORMS = [
  { id: "youtube", name: "YouTube", color: "#ff0033", abbr: "YT", kind: "Channel", limit: 5000 },
  { id: "instagram", name: "Instagram", color: "#d6249f", abbr: "IG", kind: "Business profile", limit: 2200 },
  { id: "tiktok", name: "TikTok", color: "#111111", abbr: "TT", kind: "Creator account", limit: 2200 },
  { id: "facebook", name: "Facebook", color: "#1877f2", abbr: "f", kind: "Page", limit: 5000 },
  { id: "x", name: "X (Twitter)", color: "#000000", abbr: "X", kind: "Profile", limit: 280 },
  { id: "linkedin", name: "LinkedIn", color: "#0a66c2", abbr: "in", kind: "Profile or page", limit: 3000 },
  { id: "pinterest", name: "Pinterest", color: "#e60023", abbr: "P", kind: "Board", limit: 500 },
];
const PERMS = [
  { id: "publish", label: "Publish posts", desc: "Post on my behalf to the selected accounts" },
  { id: "schedule", label: "Schedule posts and titles", desc: "Queue posts, titles and captions for later" },
  { id: "analytics", label: "Read analytics", desc: "Show reach and engagement in the dashboard" },
];
const KEY = "culturez_social_connector_v1";
const pf = (id) => PLATFORMS.find((p) => p.id === id);
const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtTime = (t) => new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const toLocalInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.5 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.4 28.8c-.5-1.5-.8-3-.8-4.8s.3-3.3.8-4.8l-7.8-6C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.800-6z" />
      <path fill="#34A853" d="M24 48c6.200 0 11.400-2 15.200-5.600l-7.500-5.800c-2 1.400-4.700 2.300-7.700 2.300-6.300 0-11.700-4-13.600-9.700l-7.800 6C6.500 42.600 14.600 48 24 48z" />
    </svg>
  );
}

function readProfileCookie() {
  const m = document.cookie.match(/(?:^|; )sc_profile=([^;]*)/);
  if (!m) return null;
  document.cookie = "sc_profile=; Max-Age=0; path=/";
  try {
    return JSON.parse(decodeURIComponent(decodeURIComponent(m[1])));
  } catch {
    return null;
  }
}

export default function SocialConnector() {
  const [page, setPage] = useState("overview");
  const [accounts, setAccounts] = useState({});
  const [posts, setPosts] = useState([]);
  const [ready, setReady] = useState(false);
  const [modal, setModal] = useState(null); // {platform, step, profile, picked, perms}
  const [toast, setToast] = useState("");
  const [banner, setBanner] = useState("");
  const [demoEmail, setDemoEmail] = useState("");
  const toastTimer = useRef();

  const say = (m) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };

  // load + handle Google redirect
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      setAccounts(saved.accounts || {});
      setPosts(saved.posts || []);
    } catch {}
    const q = new URLSearchParams(window.location.search);
    const connected = q.get("connected");
    const error = q.get("error");
    if (connected) {
      const profile = readProfileCookie();
      if (profile && pf(connected)) openStep2(connected, profile);
    }
    if (error === "google_not_configured")
      setBanner("Google sign-in keys aren't set on the server yet, so the demo chooser is being used. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable real Gmail login.");
    else if (error) setBanner("Google sign-in didn't complete. Please try again.");
    if (connected || error) window.history.replaceState({}, "", "/social-connector");
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ accounts, posts }));
  }, [accounts, posts, ready]);

  // scheduler: publish due posts
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setPosts((prev) => {
        if (!prev.some((p) => p.status === "scheduled" && p.at <= now)) return prev;
        return prev.map((p) => (p.status === "scheduled" && p.at <= now ? { ...p, status: "published", publishedAt: now } : p));
      });
    };
    tick();
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, []);

  function openStep2(platformId, profile) {
    const p = pf(platformId);
    const first = (profile.name || profile.email.split("@")[0]).split(" ")[0];
    const items = profile.channels?.length
      ? profile.channels
      : [
          { id: "main", name: `${first}'s ${p.kind}`, handle: "@" + profile.email.split("@")[0].replace(/[^a-z0-9_]/gi, "").toLowerCase() },
        ];
    setModal({ platform: platformId, step: 2, profile: { ...profile, items }, picked: items.map((i) => i.id), perms: ["publish", "schedule", "analytics"] });
  }

  function demoSignIn(email) {
    const e = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return say("Enter a valid Gmail address");
    const name = e.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    openStep2(modal.platform, { email: e, name, picture: "", channels: [] });
  }

  function finishConnect() {
    const { platform, profile, picked, perms } = modal;
    setAccounts((a) => ({
      ...a,
      [platform]: {
        email: profile.email,
        name: profile.name,
        picture: profile.picture,
        items: profile.items.filter((i) => picked.includes(i.id)),
        perms,
        connectedAt: Date.now(),
      },
    }));
    setModal({ ...modal, step: 3 });
  }

  function disconnect(id) {
    setAccounts((a) => {
      const n = { ...a };
      delete n[id];
      return n;
    });
    setPosts((ps) => ps.filter((p) => p.status !== "scheduled" || (p.platforms = p.platforms.filter((x) => x !== id)).length > 0));
    say(`${pf(id).name} disconnected`);
  }

  const connectedIds = Object.keys(accounts);
  const scheduled = posts.filter((p) => p.status === "scheduled").sort((a, b) => a.at - b.at);
  const published = posts.filter((p) => p.status === "published");

  const NAV = [
    ["overview", "▦", "Overview"],
    ["accounts", "◎", "Accounts"],
    ["compose", "✎", "Create post"],
    ["calendar", "▤", "Calendar & queue"],
  ];

  return (
    <div className={s.app}>
      <aside className={s.side}>
        <div className={s.brand}>
          <div className={s.logo}>C</div>
          <div>
            <b>Social Connector</b>
            <span>by Culturez</span>
          </div>
        </div>
        {NAV.map(([id, icon, label]) => (
          <button key={id} className={`${s.nav} ${page === id ? s.on : ""}`} onClick={() => setPage(id)}>
            <span aria-hidden>{icon}</span>
            {label}
          </button>
        ))}
        <div className={s.sideFoot}>
          Posts are saved in this browser and auto-marked as published at their scheduled time. Live posting to each network turns on once its API keys are added.
        </div>
      </aside>

      <main className={s.main}>
        {banner && <div className={s.banner}>{banner}</div>}

        {page === "overview" && (
          <Overview {...{ connectedIds, scheduled, published, posts, setPage }} />
        )}
        {page === "accounts" && (
          <Accounts
            accounts={accounts}
            onConnect={(id) => setModal({ platform: id, step: 1 })}
            onDisconnect={disconnect}
          />
        )}
        {page === "compose" && (
          <Compose
            accounts={accounts}
            goAccounts={() => setPage("accounts")}
            onSave={(post) => {
              setPosts((ps) => [post, ...ps]);
              say(post.status === "published" ? "Posted!" : `Scheduled for ${fmtDate(post.at)} at ${fmtTime(post.at)}`);
              setPage("calendar");
            }}
          />
        )}
        {page === "calendar" && (
          <Calendar
            posts={posts}
            onDelete={(id) => setPosts((ps) => ps.filter((p) => p.id !== id))}
            onPublishNow={(id) => setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, status: "published", publishedAt: Date.now() } : p)))}
            goCompose={() => setPage("compose")}
          />
        )}
      </main>

      {modal && (
        <div className={s.overlay} onClick={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className={s.modal} role="dialog" aria-modal="true">
            <div className={s.steps}>
              {[1, 2, 3].map((n) => (
                <i key={n} className={modal.step >= n ? s.on : ""} />
              ))}
            </div>

            {modal.step === 1 && (
              <>
                <h2>Connect {pf(modal.platform).name}</h2>
                <p>Sign in with your Google account to get started. You'll choose exactly what to connect next.</p>
                <button
                  className={s.gBtn}
                  onClick={() => (window.location.href = `/api/social-connector/google/start?platform=${modal.platform}`)}
                >
                  <GoogleG /> Continue with Google
                </button>
                <div className={s.sect}>Or try demo mode (no Google keys needed)</div>
                <div className={s.field}>
                  <input
                    className={s.input}
                    type="email"
                    placeholder="you@gmail.com"
                    value={demoEmail}
                    onChange={(e) => setDemoEmail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && demoSignIn(demoEmail)}
                  />
                </div>
                <div className={s.row}>
                  <button className={s.btn} onClick={() => demoSignIn(demoEmail)}>Continue</button>
                  <button className={`${s.btn} ${s.ghost}`} onClick={() => setModal(null)}>Cancel</button>
                </div>
              </>
            )}

            {modal.step === 2 && (
              <>
                <h2>Choose what to connect</h2>
                <p>
                  Signed in as <b>{modal.profile.email}</b>
                </p>
                <div className={s.sect}>{pf(modal.platform).name} {pf(modal.platform).kind.toLowerCase()}s</div>
                {modal.profile.items.map((it) => (
                  <label key={it.id} className={`${s.opt} ${modal.picked.includes(it.id) ? s.on : ""}`}>
                    <input
                      type="checkbox"
                      checked={modal.picked.includes(it.id)}
                      onChange={(e) =>
                        setModal({ ...modal, picked: e.target.checked ? [...modal.picked, it.id] : modal.picked.filter((x) => x !== it.id) })
                      }
                    />
                    <div>
                      <b>{it.name}</b>
                      <small>{it.handle}</small>
                    </div>
                  </label>
                ))}
                <div className={s.sect}>Allow Culturez to</div>
                {PERMS.map((p) => (
                  <label key={p.id} className={`${s.opt} ${modal.perms.includes(p.id) ? s.on : ""}`}>
                    <input
                      type="checkbox"
                      checked={modal.perms.includes(p.id)}
                      onChange={(e) =>
                        setModal({ ...modal, perms: e.target.checked ? [...modal.perms, p.id] : modal.perms.filter((x) => x !== p.id) })
                      }
                    />
                    <div>
                      <b>{p.label}</b>
                      <small>{p.desc}</small>
                    </div>
                  </label>
                ))}
                <div className={s.row} style={{ marginTop: 18 }}>
                  <button className={s.btn} disabled={!modal.picked.length || !modal.perms.length} onClick={finishConnect}>
                    Connect
                  </button>
                  <button className={`${s.btn} ${s.ghost}`} onClick={() => setModal(null)}>Cancel</button>
                </div>
              </>
            )}

            {modal.step === 3 && (
              <div className={s.done}>
                <div className={s.check}>✓</div>
                <h2>{pf(modal.platform).name} connected</h2>
                <p>You can now schedule posts, titles and captions to it.</p>
                <div className={s.row} style={{ justifyContent: "center" }}>
                  <button className={s.btn} onClick={() => { setModal(null); setPage("compose"); }}>Create a post</button>
                  <button className={`${s.btn} ${s.ghost}`} onClick={() => setModal(null)}>Done</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && <div className={s.toast}>{toast}</div>}
    </div>
  );
}

function Header({ title, sub, children }) {
  return (
    <div className={s.top}>
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {children}
    </div>
  );
}

function Overview({ connectedIds, scheduled, published, posts, setPage }) {
  const next = scheduled[0];
  return (
    <>
      <Header title="Overview" sub="Everything you've connected and queued, at a glance.">
        <button className={s.btn} onClick={() => setPage(connectedIds.length ? "compose" : "accounts")}>
          {connectedIds.length ? "Create post" : "Connect an account"}
        </button>
      </Header>
      <div className={s.stats}>
        <div className={`${s.card} ${s.stat}`}><small>Connected</small><b>{connectedIds.length}</b></div>
        <div className={`${s.card} ${s.stat}`}><small>Scheduled</small><b>{scheduled.length}</b></div>
        <div className={`${s.card} ${s.stat}`}><small>Published</small><b>{published.length}</b></div>
        <div className={`${s.card} ${s.stat}`}><small>Next post</small><b style={{ fontSize: 18, marginTop: 12 }}>{next ? `${fmtDate(next.at)} · ${fmtTime(next.at)}` : "—"}</b></div>
      </div>
      <div className={s.card}>
        <div className={s.sectionTitle}><h3>Recent posts</h3></div>
        {posts.length === 0 ? (
          <div className={s.empty}><b>Nothing here yet</b>Connect an account, then create your first post.</div>
        ) : (
          <PostList posts={posts.slice(0, 5)} />
        )}
      </div>
    </>
  );
}

function Accounts({ accounts, onConnect, onDisconnect }) {
  return (
    <>
      <Header title="Accounts" sub="Click Connect, pick your Google account, choose what to link. That's it." />
      <div className={s.grid}>
        {PLATFORMS.map((p) => {
          const a = accounts[p.id];
          return (
            <div key={p.id} className={`${s.card} ${s.plat}`}>
              <div className={s.platHead}>
                <div className={s.ico} style={{ background: p.color }}>{p.abbr}</div>
                <div><b>{p.name}</b><span>{p.kind}</span></div>
              </div>
              {a ? (
                <>
                  <span className={`${s.pill} ${s.ok}`}><i className={s.dot} /> Connected</span>
                  <div className={s.acct}>
                    {a.picture ? <img src={a.picture} alt="" /> : <div className={s.avatar} style={{ background: p.color }}>{(a.name || "?")[0]}</div>}
                    <div style={{ minWidth: 0 }}>
                      <b>{a.items.map((i) => i.name).join(", ")}</b>
                      <small>{a.email}</small>
                    </div>
                  </div>
                  <div className={s.row}>
                    <button className={`${s.btn} ${s.ghost}`} onClick={() => onConnect(p.id)}>Reconnect</button>
                    <button className={`${s.btn} ${s.danger}`} onClick={() => onDisconnect(p.id)}>Disconnect</button>
                  </div>
                </>
              ) : (
                <>
                  <span className={s.pill}><i className={s.dot} /> Not connected</span>
                  <button className={s.btn} onClick={() => onConnect(p.id)}>Connect</button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Compose({ accounts, onSave, goAccounts }) {
  const connected = PLATFORMS.filter((p) => accounts[p.id]);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [sel, setSel] = useState([]);
  const [when, setWhen] = useState(() => toLocalInput(new Date(Date.now() + 3600e3)));
  const limit = sel.length ? Math.min(...sel.map((id) => pf(id).limit)) : 5000;
  const valid = (title.trim() || caption.trim()) && sel.length && caption.length <= limit;

  if (!connected.length)
    return (
      <>
        <Header title="Create post" sub="Write once, schedule everywhere." />
        <div className={`${s.card} ${s.empty}`}>
          <b>No accounts connected</b>
          Connect at least one account to start scheduling.
          <div style={{ marginTop: 16 }}><button className={s.btn} onClick={goAccounts}>Go to Accounts</button></div>
        </div>
      </>
    );

  const save = (now) =>
    onSave({
      id: crypto.randomUUID(),
      title: title.trim(),
      caption,
      platforms: sel,
      at: now ? Date.now() : new Date(when).getTime(),
      status: now ? "published" : "scheduled",
      ...(now ? { publishedAt: Date.now() } : {}),
    });

  return (
    <>
      <Header title="Create post" sub="Write once, schedule everywhere." />
      <div className={s.form}>
        <div className={s.card}>
          <div className={s.field}>
            <label>Post to</label>
            <div className={s.chips}>
              {connected.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`${s.chip} ${sel.includes(p.id) ? s.on : ""}`}
                  onClick={() => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])}
                >
                  <span className={s.ico} style={{ background: p.color, width: 22, height: 22, borderRadius: 7, fontSize: 10 }}>{p.abbr}</span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
          <div className={s.field}>
            <label htmlFor="t">Title</label>
            <input id="t" className={s.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Summer drop is live" maxLength={100} />
          </div>
          <div className={s.field}>
            <label htmlFor="c">Caption</label>
            <textarea id="c" className={s.textarea} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="What do you want to say?" />
            <div className={s.hint} style={{ color: caption.length > limit ? "#b42318" : undefined }}>{caption.length} / {limit}</div>
          </div>
          <div className={s.field}>
            <label htmlFor="w">Publish date & time</label>
            <input id="w" type="datetime-local" className={s.input} value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className={s.row}>
            <button className={s.btn} disabled={!valid || new Date(when).getTime() <= Date.now()} onClick={() => save(false)}>Schedule post</button>
            <button className={`${s.btn} ${s.ghost}`} disabled={!valid} onClick={() => save(true)}>Post now</button>
          </div>
          {sel.length > 0 && new Date(when).getTime() <= Date.now() && <div className={s.hint} style={{ textAlign: "left", marginTop: 8 }}>Pick a future time to schedule.</div>}
        </div>
        <div className={s.card}>
          <div className={s.preview}>
            <h4>{title || "Your title"}</h4>
            <p>{caption || "Your caption will preview here."}</p>
          </div>
          <div className={s.sect}>Posting as</div>
          {sel.length === 0 ? <div className={s.hint} style={{ textAlign: "left" }}>Select an account.</div> : sel.map((id) => (
            <div key={id} className={s.acct} style={{ marginBottom: 8 }}>
              <div className={s.avatar} style={{ background: pf(id).color }}>{pf(id).abbr}</div>
              <div><b>{accounts[id].items[0]?.name}</b><small>{pf(id).name}</small></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function PostList({ posts, onDelete, onPublishNow }) {
  return (
    <div className={s.list}>
      {posts.map((p) => (
        <div key={p.id} className={s.post}>
          <div className={s.when}><b>{fmtDate(p.at)}</b>{fmtTime(p.at)}</div>
          <div className={s.body}>
            <b>{p.title || p.caption}</b>
            <span>{p.platforms.map((id) => pf(id).name).join(" · ")}</span>
          </div>
          <span className={`${s.tag} ${s[p.status]}`}>{p.status === "published" ? "Published" : "Scheduled"}</span>
          {onPublishNow && p.status === "scheduled" && <button className={`${s.btn} ${s.ghost}`} onClick={() => onPublishNow(p.id)}>Post now</button>}
          {onDelete && <button className={`${s.btn} ${s.danger}`} onClick={() => onDelete(p.id)}>Delete</button>}
        </div>
      ))}
    </div>
  );
}

function Calendar({ posts, onDelete, onPublishNow, goCompose }) {
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; });
  const cells = useMemo(() => {
    const start = new Date(month);
    start.setDate(1 - start.getDay());
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [month]);
  const today = new Date().toDateString();
  const sorted = [...posts].sort((a, b) => b.at - a.at);
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <>
      <Header title="Calendar & queue" sub="Everything scheduled and published.">
        <button className={s.btn} onClick={goCompose}>Create post</button>
      </Header>
      <div className={s.card} style={{ marginBottom: 20 }}>
        <div className={s.sectionTitle}>
          <h3>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h3>
          <div className={s.row}>
            <button className={`${s.btn} ${s.ghost}`} onClick={() => shift(-1)} aria-label="Previous month">←</button>
            <button className={`${s.btn} ${s.ghost}`} onClick={() => shift(1)} aria-label="Next month">→</button>
          </div>
        </div>
        <div className={s.cal}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className={s.calH}>{d}</div>)}
          {cells.map((d) => {
            const items = posts.filter((p) => new Date(p.at).toDateString() === d.toDateString());
            return (
              <div key={d.toISOString()} className={`${s.day} ${d.getMonth() !== month.getMonth() ? s.dim : ""} ${d.toDateString() === today ? s.today : ""}`}>
                {d.getDate()}
                {items.slice(0, 3).map((p) => <i key={p.id} title={p.title || p.caption}>{fmtTime(p.at)} {p.title || p.caption}</i>)}
                {items.length > 3 && <small>+{items.length - 3} more</small>}
              </div>
            );
          })}
        </div>
      </div>
      <div className={s.card}>
        <div className={s.sectionTitle}><h3>All posts</h3></div>
        {sorted.length === 0 ? <div className={s.empty}><b>No posts yet</b>Scheduled posts show up here.</div> : <PostList posts={sorted} onDelete={onDelete} onPublishNow={onPublishNow} />}
      </div>
    </>
  );
}
