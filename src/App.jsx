import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";
const GROUPS = ["O-","O+","A-","A+","B-","B+","AB-","AB+"];
const COMPAT = { "O-":["O-"],"O+":["O-","O+"],"A-":["O-","A-"],"A+":["O-","O+","A-","A+"],"B-":["O-","B-"],"B+":["O-","O+","B-","B+"],"AB-":["O-","A-","B-","AB-"],"AB+":GROUPS };
const SEED = {
  donors: [
    { id: 1, name: "Arjun K", group: "O+", area: "Payakaraopeta", daysAgo: 125, verified: true },
    { id: 2, name: "Divya S", group: "O-", area: "Visakhapatnam", daysAgo: 165, verified: true },
    { id: 3, name: "Rakesh M", group: "B+", area: "Tuni", daysAgo: 42, verified: true },
    { id: 4, name: "Harini P", group: "A+", area: "Visakhapatnam", daysAgo: 102, verified: true },
  ],
  requests: [{ id: 101, caseName: "Ward B Emergency (Demo)", hospital: "KGH Visakhapatnam", group: "O+", units: 2, urgency: "critical", accepted: ["Arjun K"], status: "open" }],
};
export default function App() {
  const [data, setData] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [form, setForm] = useState({ caseName: "", hospital: "", group: "O+", units: 1, urgency: "high" });
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {} }, [data]);
  const addReq = (e) => {
    e.preventDefault(); if (!form.caseName.trim()) return;
    setData({ ...data, requests: [{ id: Date.now(), ...form, units: Number(form.units)||1, accepted: [], status: "open" }, ...data.requests] });
    setForm({ caseName: "", hospital: "", group: "O+", units: 1, urgency: "high" });
  };
  const accept = (reqId, donorName) => setData({ ...data, requests: data.requests.map((r) => {
    if (r.id !== reqId || r.accepted.includes(donorName)) return r;
    const accepted = [...r.accepted, donorName];
    return { ...r, accepted, status: accepted.length >= r.units ? "fulfilled" : "open" };
  }) });
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">DL</div><div><h1>DonorLoop</h1><div className="muted">Blood Compatibility Matching &amp; 90-Day Eligibility (Demo Data)</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("donorloop-requests.csv", data.requests)}>Export CSV</button><button className="btn" onClick={()=>setData(SEED)}>Reset</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    <section className="kpis">
      <div className="kpi"><div className="label">Active Requests</div><h2>{data.requests.filter((r)=>r.status==="open").length}</h2></div>
      <div className="kpi"><div className="label">Eligible Donors (90d+)</div><h2>{data.donors.filter((d)=>d.daysAgo>=90).length} / {data.donors.length}</h2></div>
      <div className="kpi"><div className="label">Fulfilled Cases</div><h2>{data.requests.filter((r)=>r.status==="fulfilled").length}</h2></div>
    </section>
    <form className="card" onSubmit={addReq}><h3>Broadcast Blood Request</h3><div className="grid">
      <input className="input" placeholder="Patient / Case Label" value={form.caseName} onChange={(e)=>setForm({...form,caseName:e.target.value})} />
      <input className="input" placeholder="Hospital" value={form.hospital} onChange={(e)=>setForm({...form,hospital:e.target.value})} />
      <select className="input" value={form.group} onChange={(e)=>setForm({...form,group:e.target.value})}>{GROUPS.map((g)=><option key={g}>{g}</option>)}</select>
      <input className="input" type="number" min={1} max={10} value={form.units} onChange={(e)=>setForm({...form,units:e.target.value})} />
      <select className="input" value={form.urgency} onChange={(e)=>setForm({...form,urgency:e.target.value})}><option value="critical">Critical</option><option value="high">High</option><option value="standard">Standard</option></select>
    </div><button className="btn primary" style={{marginTop:12}} type="submit">+ Publish Request</button></form>
    {data.requests.map((r) => {
      const matches = data.donors.filter((d) => COMPAT[r.group].includes(d.group));
      const pct = Math.min(100, Math.round((r.accepted.length / r.units) * 100));
      return (<div key={r.id} className="card"><div className="between"><div><h3>{r.caseName}</h3><div className="muted">{r.hospital || "Local Hospital"} ? Blood Group <strong>{r.group}</strong> ? <span className={`pill ${r.status==="fulfilled"?"ok":"bad"}`}>{r.status.toUpperCase()}</span></div></div><strong>{r.accepted.length} / {r.units} units ({pct}%)</strong></div>
        <div className="bar"><div style={{width:`${pct}%`}} /></div>
        <div className="grid">{matches.map((d)=>(<div key={d.id} className="item between"><div><strong>{d.name}</strong> <span className="pill">{d.group}</span><div className="muted">{d.area} ? {d.daysAgo>=90 ? `Eligible (${d.daysAgo}d ago)` : `Cooldown (${d.daysAgo}d)`}</div></div>
          <button className="btn primary" disabled={r.status==="fulfilled"||d.daysAgo<90||r.accepted.includes(d.name)} onClick={()=>accept(r.id,d.name)}>{r.accepted.includes(d.name)?"Accepted":"Accept"}</button></div>))}</div>
      </div>);
    })}
    <footer className="footer"><span>DonorLoop ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}