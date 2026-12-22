import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const COMPAT = { "O-":["O-","O+","A-","A+","B-","B+","AB-","AB+"], "O+":["O+","A+","B+","AB+"], "A-":["A-","A+","AB-","AB+"], "A+":["A+","AB+"], "B-":["B-","B+","AB-","AB+"], "B+":["B+","AB+"], "AB-":["AB-","AB+"], "AB+":["AB+"] };
const SEED = {
  donors: [
    { id: 1, name: "Arjun", group: "O-", area: "Vizag", available: true, lastGapDays: 140 },
    { id: 2, name: "Meena", group: "A+", area: "Vizag", available: true, lastGapDays: 110 },
    { id: 3, name: "Vikram", group: "A+", area: "Kakinada", available: false, lastGapDays: 30 },
  ],
  requests: [{ id: 1, hospital: "King George Hospital", group: "A+", unitsNeeded: 2, confirmed: 1, status: "open", responses: {} }],
};
export default function App() {
  const [state, setState] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [dName, setDName] = useState(""); const [dGroup, setDGroup] = useState("A+"); const [dArea, setDArea] = useState("Vizag"); const [dGap, setDGap] = useState(120);
  const [hosp, setHosp] = useState(""); const [rGroup, setRGroup] = useState("A+"); const [units, setUnits] = useState(2);
  const [mode, setMode] = useState("exact");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }, [state]);
  const addDonor = (e) => { e.preventDefault(); if (!dName.trim()) return; setState((s)=>({...s,donors:[{id:Date.now(),name:dName.trim(),group:dGroup,area:dArea.trim()||"Vizag",available:true,lastGapDays:Number(dGap)||0},...s.donors]})); setDName(""); };
  const addReq = (e) => { e.preventDefault(); if (!hosp.trim()) return; setState((s)=>({...s,requests:[{id:Date.now(),hospital:hosp.trim(),group:rGroup,unitsNeeded:Number(units)||1,confirmed:0,status:"open",responses:{}},...s.requests]})); setHosp(""); };
  const respond = (reqId, donor, choice) => setState((s)=>({...s,requests:s.requests.map((r)=>{
    if (r.id!==reqId || r.status==="closed") return r;
    const responses = { ...r.responses, [donor.name]: choice };
    const confirmed = Object.values(responses).filter((v)=>v==="accepted").length;
    return { ...r, responses, confirmed, status: confirmed>=r.unitsNeeded?"closed":"open" };
  })}));
  const filteredDonors = state.donors.filter((d) => mode==="exact" ? d.group===rGroup : (COMPAT[d.group]||[]).includes(rGroup));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">DL</div><div><h1>DonorLoop</h1><div className="muted">Blood Request Coordination · Exact &amp; Compatible Search</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("donorloop.csv", state.requests)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <div className="grid">
      <form className="card" onSubmit={addDonor}><h3>Register Donor</h3><div className="grid">
        <input className="input" placeholder="Donor name" value={dName} onChange={(e)=>setDName(e.target.value)} />
        <select className="input" value={dGroup} onChange={(e)=>setDGroup(e.target.value)}>{Object.keys(COMPAT).map((g)=><option key={g}>{g}</option>)}</select>
        <input className="input" placeholder="Area" value={dArea} onChange={(e)=>setDArea(e.target.value)} />
        <input className="input" type="number" min="0" placeholder="Days since donation" value={dGap} onChange={(e)=>setDGap(e.target.value)} />
        <button className="btn primary" type="submit">+ Register</button>
      </div></form>
      <form className="card" onSubmit={addReq}><h3>Blood Request</h3><div className="grid">
        <input className="input" placeholder="Hospital" value={hosp} onChange={(e)=>setHosp(e.target.value)} />
        <select className="input" value={rGroup} onChange={(e)=>setRGroup(e.target.value)}>{Object.keys(COMPAT).map((g)=><option key={g}>{g}</option>)}</select>
        <input className="input" type="number" min="1" value={units} onChange={(e)=>setUnits(e.target.value)} />
        <button className="btn primary" type="submit">+ Create</button>
      </div></form>
    </div>
    <div className="card"><div className="between"><h3>Matching Donors for {rGroup}</h3><select className="input" value={mode} onChange={(e)=>setMode(e.target.value)}><option value="exact">Same Blood Group Only</option><option value="compat">Compatible Groups</option></select></div>
      {filteredDonors.map((d)=><div key={d.id} className="item between"><div><strong>{d.name}</strong> · <span className="pill">{d.group}</span> · {d.area} · Gap: {d.lastGapDays}d <span className={"pill " + (d.available && d.lastGapDays>=90?"ok":"warn")}>{d.available && d.lastGapDays>=90?"READY":"HOLD"}</span></div>
        <button className="btn" onClick={()=>setState((s)=>({...s,donors:s.donors.map((x)=>x.id===d.id?{...x,available:!x.available}:x)}))}>Toggle Availability</button></div>)}</div>
    <div className="card"><h3>Requests &amp; Accept/Decline</h3>{state.requests.map((r)=><div key={r.id} className="item">
      <div className="between"><strong>{r.hospital}</strong> · {r.group} · {r.confirmed}/{r.unitsNeeded} <span className={"pill " + (r.status==="closed"?"ok":"warn")}>{r.status.toUpperCase()}</span></div>
      <div className="row" style={{marginTop:8}}>{filteredDonors.filter((d)=>d.available).map((d)=><span key={d.id} className="row">
        <button className="btn primary" disabled={r.status==="closed"} onClick={()=>respond(r.id,d,"accepted")}>{d.name} Accept</button>
        <button className="btn" disabled={r.status==="closed"} onClick={()=>respond(r.id,d,"declined")}>Decline</button>
      </span>)}</div>
    </div>)}</div>
    <footer className="footer"><span>DonorLoop · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}