"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CITIES = [
  { name: "New York", lat: 40.71, lon: -74.01 },
  { name: "Los Angeles", lat: 34.05, lon: -118.24 },
  { name: "Miami", lat: 25.76, lon: -80.19 },
  { name: "Chicago", lat: 41.88, lon: -87.63 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "Sydney", lat: -33.87, lon: 151.21 },
  { name: "Singapore", lat: 1.35, lon: 103.82 },
];

const cToF = (c) => (c * 9) / 5 + 32;

function feel(dpC) {
  if (dpC < 10) return "Comfortably dry";
  if (dpC < 16) return "Comfortable";
  if (dpC < 18) return "Slightly humid";
  if (dpC < 21) return "Humid";
  if (dpC < 24) return "Very humid";
  return "Extremely humid";
}

function risk(tempC, dpC) {
  const d = tempC - dpC;
  if (d <= 2) return "High condensation risk";
  if (d <= 5) return "Moderate condensation risk";
  return "Low condensation risk";
}

function Chart({ points, unit }) {
  const w = 700, h = 220, pad = 30;
  const conv = (v) => (unit === "F" ? cToF(v) : v);
  const all = points.flatMap((p) => [conv(p.temp), conv(p.dew)]);
  const min = Math.min(...all) - 1;
  const max = Math.max(...all) + 1;
  const x = (i) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (v) => h - pad - ((conv(v) - min) / (max - min)) * (h - pad * 2);
  const line = (key) =>
    points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="24 hour temperature and dew point trend" style={{ width: "100%", height: "auto" }}>
      <text x={4} y={pad} fontSize="11" fill="#667085">{Math.round(max)}°</text>
      <text x={4} y={h - pad} fontSize="11" fill="#667085">{Math.round(min)}°</text>
      <path d={line("temp")} fill="none" stroke="#f97316" strokeWidth="2.5" />
      <path d={line("dew")} fill="none" stroke="#0e7490" strokeWidth="2.5" />
      {points.map((p, i) =>
        i % 4 === 0 ? (
          <text key={i} x={x(i)} y={h - 8} fontSize="11" fill="#667085" textAnchor="middle">
            {p.label}
          </text>
        ) : null
      )}
    </svg>
  );
}

export default function Dashboard() {
  const [city, setCity] = useState(CITIES[0].name);
  const [unit, setUnit] = useState("F");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(null);

  useEffect(() => {
    const c = CITIES.find((x) => x.name === city);
    let cancelled = false;

    async function load() {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}` +
          `&current=temperature_2m,relative_humidity_2m,dew_point_2m` +
          `&hourly=temperature_2m,dew_point_2m&past_hours=12&forecast_hours=13&timezone=auto`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Weather service unavailable");
        const j = await res.json();
        if (cancelled) return;
        const points = j.hourly.time.map((t, i) => ({
          label: t.slice(11, 13) + ":00",
          temp: j.hourly.temperature_2m[i],
          dew: j.hourly.dew_point_2m[i],
        }));
        setData({
          temp: j.current.temperature_2m,
          rh: j.current.relative_humidity_2m,
          dew: j.current.dew_point_2m,
          points,
        });
        setUpdated(new Date());
        setError("");
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load");
      }
    }

    setData(null);
    load();
    const id = setInterval(load, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [city]);

  const fmt = (c) => `${Math.round(unit === "F" ? cToF(c) : c)}°${unit}`;

  const card = { background: "white", borderRadius: 12, padding: 20, boxShadow: "0 1px 3px rgba(16,24,40,.1)" };

  return (
    <main className="site">
      <section className="hero">
        <div className="container">
          <div className="badge">AIRPOINT LIVE</div>
          <h1>Dew Point Dashboard</h1>
          <p className="heroText">Live conditions and a 24-hour trend for major cities.</p>
        </div>
      </section>

      <section className="container" style={{ padding: "32px 0" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
          <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City" style={{ padding: 10, borderRadius: 8 }}>
            {CITIES.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Unit" style={{ padding: 10, borderRadius: 8 }}>
            <option value="F">°F</option>
            <option value="C">°C</option>
          </select>
        </div>

        {error && <p style={{ color: "#b42318" }}>{error}</p>}
        {!data && !error && <p>Loading live data…</p>}

        {data && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 16 }}>
              <div style={card}><div>Temperature</div><h2>{fmt(data.temp)}</h2></div>
              <div style={card}><div>Humidity</div><h2>{Math.round(data.rh)}%</h2></div>
              <div style={card}><div>Dew point</div><h2>{fmt(data.dew)}</h2><div>{feel(data.dew)}</div></div>
              <div style={card}><div>Condensation</div><h2 style={{ fontSize: 20 }}>{risk(data.temp, data.dew)}</h2></div>
            </div>

            <div style={{ ...card, marginTop: 16 }}>
              <h2 style={{ marginTop: 0 }}>Trend (past 12h to next 12h)</h2>
              <Chart points={data.points} unit={unit} />
              <div style={{ fontSize: 13 }}>
                <span style={{ color: "#f97316" }}>━ Temperature</span>{"  "}
                <span style={{ color: "#0e7490" }}>━ Dew point</span>
              </div>
            </div>

            <p style={{ fontSize: 13, color: "#667085" }}>
              Data: Open-Meteo. Refreshes every 10 minutes
              {updated ? ` · last updated ${updated.toLocaleTimeString()}` : ""}. Estimates only.
            </p>
          </>
        )}

        <p><Link href="/">← Back to calculator</Link></p>
      </section>
    </main>
  );
}
