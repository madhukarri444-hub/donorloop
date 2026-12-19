import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const COMPAT = { "O-": ["O-","O+","A-","A+","B-","B+","AB-","AB+"], "O+": ["O+","A+","B+","AB+"], "A-": ["A-","A+","AB-","AB+"], "A+": ["A+","AB+"], "B-": ["B-","B+","AB-","AB+"], "B+": ["B+","AB+"], "AB-": ["AB-","AB+"], "AB+": ["AB+"] };
const SEED_DONORS = [
  { id: 1, name: "Arjun", group: "O-", area: "Vizag", lastDaysAgo: 120 },
  { id: 2, name: "Meena", group: "A+", area: "Kakinada", lastDaysAgo: 45 },
  { id: 3, name: "Vikram", group: "B+", area: "Payakaraopeta", lastDaysAgo: 140 },
];
export default function App() {
  const [data, setData] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { donors: SEED_DONORS, reqGroup: "A+", areaFilter: "" }; } catch { return { donors: SEED_DONORS, reqGroup: "A+", areaFilter: "" }; } });
  const [name, setName] = useState(""); const [group, setGroup] = useState("O+"); const [area, setArea] = useState("Vizag"); const [days, setDays] = useState(120);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {} }, [data]);
  const addDonor = (e) => {
    e.preventDefault(); if (!name.trim()) return;
    setData((d) => ({ ...d, donors: [{ id: Date.now(), name: name.trim(), group, area: area.trim()||"Local", lastDaysAgo: Number(days)||0 }, ...d.donors] }));
    setName("");
  };
  const logDonationToday = (id) => setData((d) => ({ ...d, donors: d.donors.map((x) => x.id === id ? { ...x, lastDaysAgo: 0 } : x) }));
  const removeDonor = (id) => setData((d) => ({ ...d, donors: d.donors.filter((x) => x.id !== id) }));
  const matches = data.donors.filter((d) => (!data.areaFilter.trim() || d.area.toLowerCase().includes(data.areaFilter.toLowerCase())));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">DL</div><div><h1>DonorLoop</h1><div className="muted">Blood Compatibility, Donor Registry &amp; 90-Day Cooldown Log</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("donorloop.csv", data.donors)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <div className="card"><h3>Recipient Requirement Filter</h3><div className="grid">
      <select className="input" value={data.reqGroup} onChange={(e)=>setData({...data,reqGroup:e.target.value})}>{Object.keys(COMPAT).map((g)=><option key={g}>{g}</option>)}</select>
      <input className="input" placeholder="Filter by city / hospital area" value={data.areaFilter} onChange={(e)=>setData({...data,areaFilter:e.target.value})} />
    </div></div>
    <form className="card" onSubmit={addDonor}><h3>Register Donor</h3><div className="grid">
      <input className="input" placeholder="Donor name" value={name} onChange={(e)=>setName(e.target.value)} />
      <select className="input" value={group} onChange={(e)=>setGroup(e.target.value)}>{Object.keys(COMPAT).map((g)=><option key={g}>{g}</option>)}</select>
      <input className="input" placeholder="Area" value={area} onChange={(e)=>setArea(e.target.value)} />
      <input className="input" type="number" min="0" placeholder="Days since last donation" value={days} onChange={(e)=>setDays(e.target.value)} />
      <button className="btn primary" type="submit">+ Register</button>
    </div></form>
    <div className="card"><h3>Donor Directory</h3>
      {matches.map((d)=>{ const eligible = d.lastDaysAgo >= 90; const compat = (COMPAT[d.group]||[]).includes(data.reqGroup); return (
        <div key={d.id} className="item between"><div><strong>{d.name}</strong> · <span className="pill">{d.group}</span> · {d.area} · {d.lastDaysAgo}d ago
          <span className={"pill " + (eligible?"ok":"warn")}>{eligible?"ELIGIBLE":"COOLDOWN"}</span>
          <span className={"pill " + (compat?"ok":"bad")}>{compat?"COMPATIBLE":"MISMATCH"}</span></div>
          <div className="row"><button className="btn primary" onClick={()=>logDonationToday(d.id)}>Log Donated Today</button><button className="btn danger" onClick={()=>removeDonor(d.id)}>Remove</button></div></div>
      ); })}</div>
    <footer className="footer"><span>DonorLoop · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}
