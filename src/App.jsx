import React, { useState } from "react";
import { Badge, Shell, Stat, downloadCsv, todayIso, uid, useStore } from "./ui.jsx";

const GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
const CAN_DONATE = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"]
};
const daysSince = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso || todayIso()).getTime()) / 86400000));

const SEED_DONORS = [
  { id: "d-1", name: "Fictional Donor A", group: "O+", area: "Central", available: true, lastDonated: "2026-06-15" },
  { id: "d-2", name: "Fictional Donor B", group: "O+", area: "East", available: true, lastDonated: "2026-11-20" },
  { id: "d-3", name: "Fictional Donor C", group: "O-", area: "Central", available: true, lastDonated: "2026-05-01" },
  { id: "d-4", name: "Fictional Donor D", group: "A+", area: "West", available: true, lastDonated: "2026-07-01" }
];
const SEED_REQS = [{ id: "r-1", patient: "Demo Ward Case 1", group: "O+", units: 2, area: "Central", status: "open", responses: {} }];

export default function App() {
  const [donors, setDonors] = useStore("shore_donorloop_donors_v3", SEED_DONORS);
  const [reqs, setReqs] = useStore("shore_donorloop_reqs_v3", SEED_REQS);
  const [selReqId, setSelReqId] = useState(reqs[0]?.id || "");
  const [compatMode, setCompatMode] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [dirGroup, setDirGroup] = useState("all");
  const [dirArea, setDirArea] = useState("");
  const [dirAvailOnly, setDirAvailOnly] = useState(false);

  const [dName, setDName] = useState("");
  const [dGroup, setDGroup] = useState("O+");
  const [dArea, setDArea] = useState("Central");
  const [dLast, setDLast] = useState("2026-06-01");
  const [rPat, setRPat] = useState("");
  const [rGroup, setRGroup] = useState("O+");
  const [rUnits, setRUnits] = useState(2);
  const [rArea, setRArea] = useState("Central");

  const activeReq = reqs.find((r) => r.id === selReqId) || reqs[0];
  const acceptedCount = (r) => Object.values(r.responses || {}).filter((v) => v === "accepted").length;

  const registerDonor = (e) => {
    e.preventDefault();
    if (!dName.trim()) return;
    setDonors((all) => [{ id: uid("d"), name: dName.trim(), group: dGroup, area: dArea.trim() || "Central", available: true, lastDonated: dLast }, ...all]);
    setDName("");
  };

  const createReq = (e) => {
    e.preventDefault();
    if (!rPat.trim()) return;
    const req = { id: uid("r"), patient: rPat.trim(), group: rGroup, units: Math.max(1, Number(rUnits) || 1), area: rArea.trim() || "Central", status: "open", responses: {} };
    setReqs((all) => [req, ...all]); setSelReqId(req.id); setRPat("");
  };

  const respond = (reqId, donorId, choice) => {
    setReqs((all) => all.map((r) => {
      if (r.id !== reqId) return r;
      const responses = { ...(r.responses || {}), [donorId]: choice };
      const acc = Object.values(responses).filter((v) => v === "accepted").length;
      return { ...r, responses, status: acc >= r.units ? "closed" : "open" };
    }));
  };

  const matchingDonors = activeReq
    ? donors
        .filter((d) => d.available && (compatMode ? CAN_DONATE[d.group].includes(activeReq.group) : d.group === activeReq.group))
        .sort((a, b) => (a.area.toLowerCase() === activeReq.area.toLowerCase() ? -1 : 1) - (b.area.toLowerCase() === activeReq.area.toLowerCase() ? -1 : 1))
    : [];

  const filteredDir = donors.filter((d) =>
    (dirGroup === "all" || d.group === dirGroup) &&
    (!dirArea.trim() || d.area.toLowerCase().includes(dirArea.trim().toLowerCase())) &&
    (!dirAvailOnly || d.available)
  );

  return (
    <Shell title="DonorLoop" subtitle="Blood Request Coordination Platform" repo="donorloop" live="donorloop-ruby.vercel.app">
      <div className="alert warn"><strong>Demo Notice:</strong> Fictional data only. The licensed blood bank makes all final donor screening and eligibility decisions.</div>

      <div className="grid g4" style={{ marginBottom: 14 }}>
        <Stat label="Donors" value={donors.length} />
        <Stat label="Available" value={donors.filter((d) => d.available).length} tone="ok" />
        <Stat label="Open Requests" value={reqs.filter((r) => r.status === "open").length} tone="warn" />
        <Stat label="Closed Requests" value={reqs.filter((r) => r.status === "closed").length} tone="info" />
      </div>

      <div className="grid g2" style={{ marginBottom: 14 }}>
        <form className="card col" onSubmit={registerDonor}>
          <h2>Register Donor (Fictional)</h2>
          <div className="row">
            <label>Alias<input value={dName} onChange={(e) => setDName(e.target.value)} required /></label>
            <label style={{ maxWidth: 100 }}>Group<select value={dGroup} onChange={(e) => setDGroup(e.target.value)}>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></label>
          </div>
          <div className="row">
            <label>Area<input value={dArea} onChange={(e) => setDArea(e.target.value)} /></label>
            <label>Last Donated<input type="date" value={dLast} onChange={(e) => setDLast(e.target.value)} /></label>
          </div>
          <button className="pri" type="submit">Add Donor</button>
        </form>

        <form className="card col" onSubmit={createReq}>
          <h2>Create Blood Request</h2>
          <div className="row">
            <label>Case Alias<input value={rPat} onChange={(e) => setRPat(e.target.value)} required /></label>
            <label style={{ maxWidth: 95 }}>Group<select value={rGroup} onChange={(e) => setRGroup(e.target.value)}>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label style={{ maxWidth: 85 }}>Units<input type="number" min="1" max="10" value={rUnits} onChange={(e) => setRUnits(e.target.value)} /></label>
          </div>
          <label>Area<input value={rArea} onChange={(e) => setRArea(e.target.value)} /></label>
          <button className="pri" type="submit">Create Request</button>
        </form>
      </div>

      {activeReq && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <div><h2 style={{ marginBottom: 2 }}>{activeReq.patient} ({activeReq.group}, {acceptedCount(activeReq)}/{activeReq.units} confirmed)</h2><Badge text={activeReq.status.toUpperCase()} tone={activeReq.status === "closed" ? "ok" : "warn"} /></div>
            <label className="chk"><input type="checkbox" checked={compatMode} onChange={(e) => setCompatMode(e.target.checked)} /> Include compatible groups</label>
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Donor</th><th>Group</th><th>Area (Sorted)</th><th>Gap Check</th><th>Response</th><th>Action</th></tr></thead>
              <tbody>
                {matchingDonors.map((d) => {
                  const gap = daysSince(d.lastDonated);
                  const resp = activeReq.responses?.[d.id] || "pending";
                  return (
                    <tr key={d.id}>
                      <td><strong>{d.name}</strong></td>
                      <td><Badge text={d.group} tone="info" /></td>
                      <td>{d.area} {d.area.toLowerCase() === activeReq.area.toLowerCase() && <Badge text="Near" tone="ok" />}</td>
                      <td><Badge text={`${gap}d ago${gap < 90 ? " (<90d check)" : ""}`} tone={gap < 90 ? "warn" : "ok"} /></td>
                      <td><Badge text={resp} tone={resp === "accepted" ? "ok" : resp === "declined" ? "bad" : ""} /></td>
                      <td className="row">
                        <button className="sm ok" disabled={activeReq.status === "closed" && resp !== "accepted"} onClick={() => respond(activeReq.id, d.id, "accepted")}>Accept</button>
                        <button className="sm bad" onClick={() => respond(activeReq.id, d.id, "declined")}>Decline</button>
                      </td>
                    </tr>
                  );
                })}
                {!matchingDonors.length && <tr><td colSpan="6" className="muted">No matching available donors.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid g2">
        <div className="card tbl-wrap">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>Request History</h2>
            <div className="row">
              <select value={historyFilter} onChange={(e) => setHistoryFilter(e.target.value)} style={{ maxWidth: 110 }}><option value="all">All</option><option value="open">Open</option><option value="closed">Closed</option></select>
              <button className="sm" onClick={() => downloadCsv("donorloop-history.csv", reqs.map((r) => ({ patient: r.patient, group: r.group, units: r.units, confirmed: acceptedCount(r), status: r.status })))}>CSV</button>
            </div>
          </div>
          <table>
            <thead><tr><th>Case</th><th>Group</th><th>Units</th><th>Status</th><th>View</th></tr></thead>
            <tbody>{reqs.filter((r) => historyFilter === "all" || r.status === historyFilter).map((r) => <tr key={r.id}><td>{r.patient}</td><td>{r.group}</td><td>{acceptedCount(r)}/{r.units}</td><td><Badge text={r.status} tone={r.status === "closed" ? "ok" : "warn"} /></td><td><button className="sm" onClick={() => setSelReqId(r.id)}>Match</button></td></tr>)}</tbody>
          </table>
        </div>
        <div className="card tbl-wrap">
          <h2>Standalone Donor Search & Directory</h2>
          <div className="row" style={{ marginBottom: 8 }}>
            <select value={dirGroup} onChange={(e) => setDirGroup(e.target.value)} style={{ maxWidth: 110 }}>
              <option value="all">All</option>{GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
            <input placeholder="Filter area..." value={dirArea} onChange={(e) => setDirArea(e.target.value)} />
            <label className="chk"><input type="checkbox" checked={dirAvailOnly} onChange={(e) => setDirAvailOnly(e.target.checked)} /> Avail only</label>
          </div>
          <table>
            <thead><tr><th>Alias</th><th>Group</th><th>Area</th><th>Available</th></tr></thead>
            <tbody>{filteredDir.map((d) => <tr key={d.id}><td>{d.name}</td><td>{d.group}</td><td>{d.area}</td><td><button className={`sm ${d.available ? "ok" : ""}`} onClick={() => setDonors((all) => all.map((x) => (x.id === d.id ? { ...x, available: !x.available } : x)))}>{d.available ? "Yes" : "Paused"}</button></td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}