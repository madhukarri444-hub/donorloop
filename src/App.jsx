import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
const GROUPS = ["O-","O+","A-","A+","B-","B+","AB-","AB+"];
const COMPAT = { "O-":["O-"], "O+":["O-","O+"], "A-":["O-","A-"], "A+":["O-","O+","A-","A+"], "B-":["O-","B-"], "B+":["O-","O+","B-","B+"], "AB-":["O-","A-","B-","AB-"], "AB+":GROUPS };
const SEED = {
  donors: [
    { id: 1, name: "Arjun K", group: "O+", area: "Payakaraopeta", daysAgo: 125 },
    { id: 2, name: "Divya S", group: "O-", area: "Visakhapatnam", daysAgo: 160 },
    { id: 3, name: "Rakesh M", group: "B+", area: "Tuni", daysAgo: 45 },
  ],
  requests: [{ id: 101, patient: "Demo Case #101", group: "O+", units: 2, area: "Visakhapatnam", accepted: ["Arjun K"], status: "open" }],
};
export default function App() {
  const [data, setData] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [patient, setPatient] = useState("");
  const [group, setGroup] = useState("O+");
  const [units, setUnits] = useState(1);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {} }, [data]);
  const addReq = (e) => {
    e.preventDefault(); if (!patient.trim()) return;
    setData({ ...data, requests: [{ id: Date.now(), patient: patient.trim(), group, units: Number(units)||1, area: "Visakhapatnam", accepted: [], status: "open" }, ...data.requests] });
    setPatient("");
  };
  const accept = (reqId, donorName) => setData({
    ...data,
    requests: data.requests.map((r) => {
      if (r.id !== reqId || r.accepted.includes(donorName)) return r;
      const accepted = [...r.accepted, donorName];
      return { ...r, accepted, status: accepted.length >= r.units ? "fulfilled" : "open" };
    }),
  });
  return (<div className="wrap">
    <header className="between"><div className="row"><div className="logo">DL</div><div><h1 style={{margin:0}}>DonorLoop</h1><div className="muted">Blood Request Coordination (Fictional Demo Data)</div></div></div>
      <div className="row"><button className="btn" onClick={()=>setData(SEED)}>Reset</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    <form className="card row" onSubmit={addReq}>
      <input className="input" placeholder="Case / patient label" value={patient} onChange={(e)=>setPatient(e.target.value)} />
      <select className="input" style={{maxWidth:100}} value={group} onChange={(e)=>setGroup(e.target.value)}>{GROUPS.map((g)=><option key={g}>{g}</option>)}</select>
      <input className="input" style={{maxWidth:80}} type="number" min={1} max={10} value={units} onChange={(e)=>setUnits(e.target.value)} />
      <button className="btn primary" type="submit">+ Publish Request</button>
    </form>
    <section>{data.requests.map((r) => {
      const matches = data.donors.filter((d) => COMPAT[r.group].includes(d.group));
      return (<div key={r.id} className="card">
        <div className="between"><div><strong>{r.patient}</strong> <span className="pill">{r.group}</span> <span className="pill">{r.status.toUpperCase()}</span></div><div><strong>{r.accepted.length} / {r.units} units</strong></div></div>
        <div className="grid">{matches.map((d)=>(<div key={d.id} className="card between" style={{marginTop:8}}>
          <div><strong>{d.name}</strong> ({d.group})<div className="muted">{d.area} ? {d.daysAgo>=90?"90d gap OK":"Check 90d gap"}</div></div>
          <button className="btn primary" disabled={r.status==="fulfilled"||r.accepted.includes(d.name)} onClick={()=>accept(r.id,d.name)}>{r.accepted.includes(d.name)?"Accepted":"Accept"}</button>
        </div>))}</div>
      </div>);
    })}</section>
    <footer className="footer between"><span>DonorLoop ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}