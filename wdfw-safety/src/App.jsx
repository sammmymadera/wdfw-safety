import { useState, useRef, useEffect, useCallback } from "react";

// ─── Personnel storage (localStorage) ────────────────────────────────────────
const PERSONNEL_KEY = "wdfw_personnel";

function loadPersonnel() {
  try {
    const raw = localStorage.getItem(PERSONNEL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function savePersonnel(list) {
  try { localStorage.setItem(PERSONNEL_KEY, JSON.stringify(list)); } catch {}
}

// ─── Anthropic API call ───────────────────────────────────────────────────────
// Your API key is stored in .env as VITE_ANTHROPIC_API_KEY
async function callClaude(systemPrompt, userPrompt) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Missing VITE_ANTHROPIC_API_KEY environment variable.");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const text = data.content?.map((b) => b.text || "").join("") || "";
  const clean = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  return JSON.parse(clean);
}

// ─── PDF generation (print-to-PDF via new window) ────────────────────────────
function generateJHAPDF(jhaData, meta) {
  const { jobClass, department, employeeName, supervisor, preparedBy, date, rows } = {
    ...jhaData,
    ...meta,
  };
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>JHA - ${employeeName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@300;400;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Source Sans 3', Arial, sans-serif; font-size: 10pt; color: #111; background: white; padding: 0.5in; }
  .logo-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
  .logo-badge { width: 48px; height: 48px; background: #2c5f2e; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 8pt; font-weight: 700; text-align: center; line-height: 1.1; flex-shrink: 0; }
  .logo-text { font-size: 9pt; color: #444; line-height: 1.4; }
  .notice-box { float: right; border: 1px solid #ccc; background: #f8f8f0; padding: 6px 10px; font-size: 8pt; width: 220px; margin-left: 12px; margin-bottom: 8px; line-height: 1.4; }
  h1 { font-size: 15pt; font-weight: 600; text-align: center; margin-bottom: 3px; }
  .subtitle { text-align: center; font-style: italic; font-size: 9pt; color: #555; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
  .meta-table td { border: 1px solid #aaa; padding: 5px 8px; font-size: 10pt; }
  .cert-row td { background: #d8e8d0; font-style: italic; font-size: 9pt; padding: 6px 8px; border: 1px solid #aaa; }
  .main-table th { background: #2c5f2e; color: white; font-weight: 600; font-size: 9pt; padding: 6px 8px; border: 1px solid #1a3d1c; text-align: left; }
  .main-table td { border: 1px solid #bbb; padding: 6px 8px; vertical-align: top; font-size: 9pt; line-height: 1.4; }
  .main-table tr:nth-child(even) td { background: #f5f9f5; }
  .main-table td ul { padding-left: 14px; }
  .main-table td ul li { margin-bottom: 2px; }
  .sig-section { margin-top: 16px; border: 1px solid #aaa; }
  .sig-cert { padding: 6px 10px; font-style: italic; font-size: 9pt; background: #f0f0e8; border-bottom: 1px solid #ccc; }
  .sig-row { display: flex; }
  .sig-cell { flex: 1; padding: 8px 10px; border-right: 1px solid #ccc; }
  .sig-cell:last-child { border-right: none; }
  .sig-cell label { font-weight: 600; font-size: 9pt; display: block; margin-bottom: 4px; }
  .sig-line { border-bottom: 1px solid #777; height: 22px; }
  .footer { margin-top: 10px; font-size: 8pt; color: #666; text-align: right; }
  @media print { @page { margin: 0.5in; } body { padding: 0; } }
</style>
</head>
<body>
<div class="notice-box">Enter information electronically in shaded areas, name Word document file, and save to device.<br>Or print document to enter information manually.</div>
<div class="logo-row">
  <div class="logo-badge">WDFW</div>
  <div class="logo-text">Washington<br>Department of<br><strong>Fish and Wildlife</strong></div>
</div>
<h1>Appendix A: Job Hazard Analysis (JHA) Worksheet – Classification</h1>
<p class="subtitle">(used to identify hazards according to job classification)</p>
<table class="meta-table" style="clear:both;margin-top:8px">
  <tr>
    <td><strong>Job Classification:</strong> ${jobClass}</td>
    <td><strong>Department:</strong> ${department}</td>
  </tr>
  <tr>
    <td><strong>Employee Name:</strong> ${employeeName}</td>
    <td><strong>Date:</strong> ${date}</td>
  </tr>
  <tr>
    <td><strong>Supervisor:</strong> ${supervisor}</td>
    <td><strong>Prepared By:</strong> ${preparedBy}</td>
  </tr>
</table>
<table style="margin-bottom:10px">
  <tr class="cert-row">
    <td><em>This Position-Specific JHA certifies that the employee has been made aware of the hazards they may encounter through the course of their typical duties. JHAs specific to tasks and equipment will be provided by supervisors as needed.</em></td>
  </tr>
</table>
<table class="main-table">
  <thead>
    <tr>
      <th style="width:16%">General</th>
      <th style="width:28%">Hazards – Consequences</th>
      <th style="width:22%">Controls (Safeguards, Best Practices)</th>
      <th style="width:17%">PPE</th>
      <th style="width:17%">Training</th>
    </tr>
  </thead>
  <tbody>
    ${rows
      .map(
        (row) => `
    <tr>
      <td><strong>${row.general}</strong></td>
      <td><ul>${row.hazards.map((h) => `<li>${h}</li>`).join("")}</ul></td>
      <td><ul>${row.controls.map((c) => `<li>${c}</li>`).join("")}</ul></td>
      <td><ul>${row.ppe.map((p) => `<li>${p}</li>`).join("")}</ul></td>
      <td><ul>${row.training.map((t) => `<li>${t}</li>`).join("")}</ul></td>
    </tr>`
      )
      .join("")}
  </tbody>
</table>
<div class="sig-section">
  <div class="sig-cert"><em>I have read and understand the contents of the job hazard analysis and the controls required to mitigate the risks from the identified hazards</em></div>
  <div class="sig-row">
    <div class="sig-cell"><label>Name</label><div class="sig-line"></div></div>
    <div class="sig-cell"><label>Date</label><div class="sig-line"></div></div>
  </div>
</div>
<div class="footer">Page 1 of 1 &nbsp;&nbsp; Revised June 13, 2023</div>
</body>
</html>`;
}

function generateCommitteePDF(data) {
  const {
    month, year, meetingDate, facility, chairperson,
    employeeMembers, mgmtMembers, absentMembers,
    oldBusiness, newBusiness, accidentReview, otherBusiness,
    referredItems, nextMeeting,
  } = data;
  const title = `${month} ${year} Safety Committee Notes`;
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@300;400;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Source Sans 3', Arial, sans-serif; font-size: 10pt; color: #111; background: white; padding: 0.5in; }
  .logo-row { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .logo-badge { width: 48px; height: 48px; background: #2c5f2e; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 8pt; font-weight: 700; text-align: center; line-height: 1.1; flex-shrink: 0; }
  h1 { font-size: 15pt; font-weight: 700; text-align: center; margin-bottom: 2px; }
  .period-label { text-align: center; font-size: 11pt; color: #2c5f2e; font-weight: 600; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
  th { background: #2c5f2e; color: white; padding: 5px 8px; font-size: 9pt; border: 1px solid #1a3d1c; text-align: left; }
  td { border: 1px solid #bbb; padding: 5px 8px; font-size: 9pt; vertical-align: top; }
  tr:nth-child(even) td { background: #f5f9f5; }
  .section-hdr { font-weight: 700; font-size: 10pt; margin: 10px 0 4px 0; }
  .footer-note { font-size: 8pt; color: #555; margin-top: 14px; line-height: 1.6; }
  @media print { @page { margin: 0.5in; } body { padding: 0; } }
</style>
</head>
<body>
<div class="logo-row">
  <div class="logo-badge">WDFW</div>
  <div style="font-size:9pt;color:#444;line-height:1.4">Washington<br>Department of<br><strong>Fish and Wildlife</strong></div>
</div>
<h1>MINUTES OF SAFETY COMMITTEE OR MEETING</h1>
<div class="period-label">${title}</div>
<table>
  <tr>
    <td><strong>Meeting date:</strong> ${meetingDate}</td>
    <td><strong>Facility:</strong> ${facility}</td>
    <td><strong>Chairperson:</strong> ${chairperson}</td>
  </tr>
</table>
<table>
  <tr><th>Employee Members Present</th><th>Mgmt. Members Present</th><th>Members Absent</th></tr>
  <tr>
    <td>${employeeMembers || "&nbsp;"}</td>
    <td>${mgmtMembers || "&nbsp;"}</td>
    <td>${absentMembers || "None"}</td>
  </tr>
</table>
<p class="section-hdr">I. Read/approve/correct minutes from previous meeting:</p>
<table><tr><td style="height:28px">&nbsp;</td></tr></table>
<p class="section-hdr">II. Old business (progress report on items from previous meetings):</p>
<table>
  <tr><th style="width:40%">Item</th><th style="width:30%">Status</th><th style="width:30%">Assigned to</th></tr>
  ${
    oldBusiness?.length
      ? oldBusiness.map((r) => `<tr><td>${r.item}</td><td>${r.status}</td><td>${r.assigned}</td></tr>`).join("")
      : `<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>`
  }
</table>
<p class="section-hdr">III. New business (hazards, improvements to safety program procedures, safety training, etc.):</p>
<table>
  <tr><th style="width:40%">Item</th><th style="width:30%">Possible Resolution</th><th style="width:30%">Assigned to</th></tr>
  ${
    newBusiness?.length
      ? newBusiness.map((r) => `<tr><td>${r.item}</td><td>${r.resolution}</td><td>${r.assigned}</td></tr>`).join("")
      : `<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>`
  }
</table>
<p class="section-hdr">IV. Review accident and inspection reports for root cause and resolution:</p>
<table><tr><td style="min-height:36px">${accidentReview || "&nbsp;"}</td></tr></table>
<p class="section-hdr">V. Other business (training done, safety tips/notices/reminders, etc.):</p>
<table><tr><td style="min-height:36px">${otherBusiness || "&nbsp;"}</td></tr></table>
<p class="section-hdr">VI. Items referred to Safety Office/Appointing Authority (unable to resolve at local/regional level)</p>
<table>
  <tr><th style="width:35%">Item</th><th style="width:32%">Possible Resolution</th><th style="width:33%">Barrier(s) to Resolution</th></tr>
  ${
    referredItems?.length
      ? referredItems.map((r) => `<tr><td>${r.item}</td><td>${r.resolution}</td><td>${r.barriers}</td></tr>`).join("")
      : `<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>`
  }
</table>
<p style="font-weight:600;font-size:9.5pt;margin-bottom:6px">Review and response by Appointing Authority within 60 days (if necessary):</p>
<table><tr><td style="height:24px">&nbsp;</td></tr></table>
<p style="font-weight:600;margin-top:8px;font-size:10pt">Next meeting: ${nextMeeting || "_________________________"}</p>
<div class="footer-note">
  <strong>Send original to Safetyoffice@dfw.wa.gov</strong> &nbsp;&nbsp;&nbsp; *Attach additional pages if more room is needed<br>
  <strong>Send Copies to:</strong><br>
  Hatcheries - Complex Manager and Hatchery Division Administrative Support<br>
  Wildlife Areas – Regional Program Manager<br>
  Multi-Program Offices – Regional Director<br>
  Single-Program Offices - Program Division Manager<br>
  All facilities - If Section VI is completed, send a copy to the appropriate program Assistant Director
</div>
</body>
</html>`;
}

// ─── Speech Recognition Hook ──────────────────────────────────────────────────
function useSpeech(onResult) {
  const recRef = useRef(null);
  const [listening, setListening] = useState(false);

  const start = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Speech recognition not supported. Please use Chrome or Edge.");
      return;
    }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (e) => onResult(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }, [onResult]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, start, stop };
}

// ─── Design tokens ────────────────────────────────────────────────────────────
const G = {
  dark: "#0f1a10",
  panel: "#151f16",
  card: "#1b2a1c",
  border: "#2a3d2b",
  green: "#3a7d44",
  greenLight: "#4a9855",
  text: "#e8f0e9",
  muted: "#8aab8e",
  accent: "#7ecb8f",
};

const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');
  *, *::before, *::after { box-sizing: border-box; }
  html, body, #root { margin: 0; padding: 0; min-height: 100vh; }
  body { background: ${G.dark}; }

  .app { min-height: 100vh; background: ${G.dark}; color: ${G.text}; font-family: 'DM Sans', sans-serif; font-weight: 300; }

  /* Header */
  .hdr { background: ${G.panel}; border-bottom: 1px solid ${G.border}; padding: 14px 24px; display: flex; align-items: center; gap: 14px; position: sticky; top: 0; z-index: 10; }
  .hdr-badge { width: 42px; height: 42px; background: ${G.green}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: 'Syne', sans-serif; font-size: 10px; font-weight: 700; color: white; text-align: center; line-height: 1.1; flex-shrink: 0; }
  .hdr-title { font-family: 'Syne', sans-serif; font-size: 18px; font-weight: 700; color: ${G.accent}; line-height: 1; }
  .hdr-sub { font-size: 11px; color: ${G.muted}; margin-top: 2px; }

  /* Layout */
  .main { max-width: 820px; margin: 0 auto; padding: 32px 20px 60px; }

  /* Home cards */
  .home-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 32px; }
  @media (max-width: 520px) { .home-cards { grid-template-columns: 1fr; } }
  .home-card { background: ${G.card}; border: 1px solid ${G.border}; border-radius: 14px; padding: 30px 24px; cursor: pointer; transition: border-color 0.2s, transform 0.15s, box-shadow 0.2s; text-align: center; }
  .home-card:hover { border-color: ${G.greenLight}; transform: translateY(-3px); box-shadow: 0 8px 32px rgba(58,125,68,0.15); }
  .home-card-icon { font-size: 38px; margin-bottom: 12px; }
  .home-card-title { font-family: 'Syne', sans-serif; font-size: 17px; font-weight: 700; color: ${G.accent}; margin-bottom: 8px; }
  .home-card-desc { font-size: 13px; color: ${G.muted}; line-height: 1.6; }

  /* Section heading */
  .sec-label { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 700; color: ${G.accent}; margin-bottom: 20px; }

  /* Back button */
  .back-btn { background: none; border: 1px solid ${G.border}; color: ${G.muted}; padding: 7px 16px; border-radius: 7px; cursor: pointer; font-size: 13px; margin-bottom: 20px; transition: border-color 0.2s, color 0.2s; }
  .back-btn:hover { border-color: ${G.greenLight}; color: ${G.text}; }

  /* Cards */
  .card { background: ${G.card}; border: 1px solid ${G.border}; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
  .card-title { font-family: 'Syne', sans-serif; font-size: 12px; font-weight: 700; color: ${G.accent}; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.07em; }

  /* Form fields */
  .fg { margin-bottom: 14px; }
  .fg label { display: block; font-size: 11px; font-weight: 500; color: ${G.muted}; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.05em; }
  .fr2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .fr3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
  @media (max-width: 600px) { .fr2, .fr3 { grid-template-columns: 1fr; } }
  input, select, textarea { width: 100%; background: ${G.panel}; border: 1px solid ${G.border}; border-radius: 7px; color: ${G.text}; padding: 9px 12px; font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none; transition: border-color 0.2s; }
  input:focus, select:focus, textarea:focus { border-color: ${G.greenLight}; }
  select option { background: ${G.panel}; }
  textarea { resize: vertical; min-height: 90px; line-height: 1.5; }
  .helper { font-size: 12px; color: ${G.muted}; margin-top: 4px; line-height: 1.4; }

  /* Voice input row */
  .voice-row { display: flex; gap: 10px; align-items: flex-start; }
  .voice-row textarea { flex: 1; }
  .mic-btn { flex-shrink: 0; width: 42px; height: 42px; border-radius: 50%; border: 1px solid ${G.border}; background: ${G.card}; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 18px; transition: background 0.2s, border-color 0.2s; }
  .mic-btn.on { background: #7d2020; border-color: #c0392b; animation: pulse 1s ease-in-out infinite; }
  .mic-btn:hover:not(.on) { background: ${G.green}; border-color: ${G.greenLight}; }
  @keyframes pulse { 0%,100% { transform:scale(1); } 50% { transform:scale(1.12); } }
  .listening-label { font-size: 12px; color: #e74c3c; margin-top: 4px; }

  /* Buttons */
  .btn-primary { width: 100%; padding: 13px; background: ${G.green}; color: white; border: none; border-radius: 8px; font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 700; cursor: pointer; transition: background 0.2s; margin-top: 18px; }
  .btn-primary:hover:not(:disabled) { background: ${G.greenLight}; }
  .btn-primary:disabled { background: ${G.border}; color: ${G.muted}; cursor: not-allowed; }
  .btn-pdf { width: 100%; padding: 13px; background: #1a4a2a; color: ${G.accent}; border: 1px solid ${G.greenLight}; border-radius: 8px; font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 700; cursor: pointer; transition: background 0.2s; margin-top: 10px; }
  .btn-pdf:hover { background: #2a6a3a; }

  /* Status bar */
  .status { background: ${G.panel}; border: 1px solid ${G.border}; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; font-size: 13px; color: ${G.muted}; }
  .status.done { color: ${G.accent}; border-color: ${G.greenLight}; }
  .spinner { display: inline-block; width: 14px; height: 14px; border: 2px solid ${G.border}; border-top-color: ${G.accent}; border-radius: 50%; animation: spin 0.7s linear infinite; vertical-align: middle; margin-right: 8px; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* Preview section */
  .preview { background: ${G.panel}; border: 1px solid ${G.border}; border-radius: 12px; padding: 20px; margin-top: 16px; }
  .preview h3 { font-family: 'Syne', sans-serif; font-size: 14px; color: ${G.accent}; margin-bottom: 14px; }

  /* JHA row preview */
  .jha-row-preview { border: 1px solid ${G.border}; border-radius: 8px; padding: 12px 14px; margin-bottom: 10px; }
  .jha-row-title { font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 600; color: ${G.accent}; margin-bottom: 8px; }
  .jha-sub { font-size: 12px; color: ${G.muted}; margin-bottom: 6px; }
  .jha-sub strong { color: ${G.text}; }
  .jha-sub ul { margin: 3px 0 0 16px; }
  .jha-sub ul li { font-size: 12px; color: ${G.text}; line-height: 1.5; }
  .chip-row { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 4px; }
  .chip { background: ${G.card}; border: 1px solid ${G.border}; border-radius: 20px; padding: 3px 10px; font-size: 11px; color: ${G.text}; }

  /* Personnel chips */
  .pers-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .pers-chip { background: ${G.green}; color: white; border: none; border-radius: 20px; padding: 3px 11px; font-size: 11px; cursor: pointer; transition: background 0.2s; }
  .pers-chip:hover { background: ${G.greenLight}; }

  /* Committee preview blocks */
  .comm-block { margin-bottom: 12px; }
  .comm-block-title { font-family: 'Syne', sans-serif; font-size: 11px; font-weight: 700; color: ${G.accent}; text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 6px; }
  .comm-item { border-left: 2px solid ${G.border}; padding-left: 10px; margin-bottom: 6px; }
  .comm-item.incident { border-left-color: #c0392b; }
  .comm-item-main { font-size: 13px; color: ${G.text}; }
  .comm-item-sub { font-size: 12px; color: ${G.muted}; margin-top: 2px; }
`;

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState("home");
  const [personnel, setPersonnel] = useState(() => loadPersonnel());

  const addPersonnel = useCallback((names) => {
    setPersonnel((prev) => {
      const next = [...prev];
      let changed = false;
      names.forEach((n) => {
        if (n && n.trim() && !prev.includes(n.trim())) {
          next.push(n.trim());
          changed = true;
        }
      });
      if (changed) savePersonnel(next);
      return changed ? next : prev;
    });
  }, []);

  return (
    <>
      <style>{globalCSS}</style>
      <div className="app">
        <header className="hdr">
          <div className="hdr-badge">WDFW</div>
          <div>
            <div className="hdr-title">Safety Document Generator</div>
            <div className="hdr-sub">Washington Dept. of Fish and Wildlife</div>
          </div>
        </header>
        <div className="main">
          {view === "home" && <HomeView setView={setView} />}
          {view === "jha" && <JHAView setView={setView} personnel={personnel} addPersonnel={addPersonnel} />}
          {view === "committee" && <CommitteeView setView={setView} personnel={personnel} addPersonnel={addPersonnel} />}
        </div>
      </div>
    </>
  );
}

// ─── Home View ────────────────────────────────────────────────────────────────
function HomeView({ setView }) {
  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 800, color: G.accent, marginBottom: 8 }}>
          What are we creating today?
        </div>
        <div style={{ fontSize: 14, color: G.muted }}>
          Select a document type to get started
        </div>
      </div>
      <div className="home-cards">
        <div className="home-card" onClick={() => setView("jha")}>
          <div className="home-card-icon">🦺</div>
          <div className="home-card-title">Job Hazard Analysis</div>
          <div className="home-card-desc">
            Generate a position-specific JHA with AI-identified hazards, controls, PPE, and required training.
          </div>
        </div>
        <div className="home-card" onClick={() => setView("committee")}>
          <div className="home-card-icon">📋</div>
          <div className="home-card-title">Safety Committee Minutes</div>
          <div className="home-card-desc">
            Fill out monthly safety meeting minutes with old business, new issues, incidents, and action items.
          </div>
        </div>
      </div>
      <div style={{ textAlign: "center", fontSize: 12, color: G.muted, lineHeight: 1.6 }}>
        Use voice input or type your details.<br />AI will parse and fill in the official WDFW forms for you.
      </div>
    </>
  );
}

// ─── JHA View ─────────────────────────────────────────────────────────────────
function JHAView({ setView, personnel, addPersonnel }) {
  const today = new Date().toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
  const [f, setF] = useState({
    jobClass: "", department: "Fish", employeeName: "",
    supervisor: "", preparedBy: "", date: today, environment: "",
  });
  const upd = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const [voice, setVoice] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState(null);

  const { listening, start, stop } = useSpeech((t) => setVoice((v) => (v ? v + " " : "") + t));

  const generate = async () => {
    if (!f.jobClass && !voice) return alert("Enter a job classification or describe the tasks.");
    setLoading(true);
    setResult(null);
    setStatus("Analyzing position and identifying hazards...");
    try {
      const sys = `You are a Washington State Department of Fish and Wildlife (WDFW) safety officer.
Generate a thorough Job Hazard Analysis for the described position.
Return ONLY valid JSON with no markdown fences, no extra text, no preamble.
Shape:
{
  "jobClass": "full job title string",
  "rows": [
    {
      "general": "category label",
      "hazards": ["hazard – consequence", "hazard – consequence", "hazard – consequence"],
      "controls": ["control 1", "control 2", "control 3"],
      "ppe": ["item 1", "item 2"],
      "training": ["training 1", "training 2"]
    }
  ]
}
Create 5-8 rows covering all relevant hazard categories.
Be specific to WDFW work in Washington State. Consider the environment (hatchery, field, weir, office).
Use plain, professional language. No em dashes. No bullet symbols in strings.`;

      const usr = `Job classification: ${f.jobClass || "not specified"}
Department: ${f.department}
Work environment: ${f.environment || "not specified"}
Employee name: ${f.employeeName || "not specified"}
Additional task details: ${voice || "none"}`;

      const data = await callClaude(sys, usr);
      if (data.jobClass && !f.jobClass) upd("jobClass", data.jobClass);
      setResult(data);
      setStatus(`Done. ${data.rows?.length} hazard categories generated.`);
      if (f.employeeName) addPersonnel([f.employeeName]);
      if (f.supervisor) addPersonnel([f.supervisor]);
      if (f.preparedBy) addPersonnel([f.preparedBy]);
    } catch (e) {
      console.error(e);
      setStatus("Error: " + e.message);
    }
    setLoading(false);
  };

  const openPDF = () => {
    const html = generateJHAPDF(result, f);
    const w = window.open("", "_blank");
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 700);
  };

  const filteredPersonnel = (val) =>
    personnel.filter((p) => !val || p.toLowerCase().includes(val.toLowerCase())).slice(0, 6);

  return (
    <>
      <button className="back-btn" onClick={() => setView("home")}>← Back</button>
      <div className="sec-label">🦺 Job Hazard Analysis</div>

      <div className="card">
        <div className="card-title">Employee and Position</div>
        <div className="fr2">
          <div className="fg">
            <label>Job Classification / Title *</label>
            <input value={f.jobClass} onChange={(e) => upd("jobClass", e.target.value)} placeholder="e.g. Fish Biologist, Hatchery Technician" />
          </div>
          <div className="fg">
            <label>Department</label>
            <select value={f.department} onChange={(e) => upd("department", e.target.value)}>
              {["Fish","Wildlife","Habitat","IT","HR","Administration","Enforcement"].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="fr2">
          <div className="fg">
            <label>Employee Name</label>
            <input value={f.employeeName} onChange={(e) => upd("employeeName", e.target.value)} placeholder="Full name" />
            {filteredPersonnel(f.employeeName).length > 0 && (
              <div className="pers-row">
                {filteredPersonnel(f.employeeName).map((p) => (
                  <button key={p} className="pers-chip" onClick={() => upd("employeeName", p)}>{p}</button>
                ))}
              </div>
            )}
          </div>
          <div className="fg">
            <label>Supervisor</label>
            <input value={f.supervisor} onChange={(e) => upd("supervisor", e.target.value)} placeholder="Supervisor name" />
            {filteredPersonnel(f.supervisor).length > 0 && (
              <div className="pers-row">
                {filteredPersonnel(f.supervisor).map((p) => (
                  <button key={p} className="pers-chip" onClick={() => upd("supervisor", p)}>{p}</button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="fr3">
          <div className="fg">
            <label>Prepared By</label>
            <input value={f.preparedBy} onChange={(e) => upd("preparedBy", e.target.value)} placeholder="Your name" />
          </div>
          <div className="fg">
            <label>Date (editable)</label>
            <input value={f.date} onChange={(e) => upd("date", e.target.value)} />
          </div>
          <div className="fg">
            <label>Work Environment</label>
            <select value={f.environment} onChange={(e) => upd("environment", e.target.value)}>
              <option value="">Select...</option>
              <option value="office">Office</option>
              <option value="hatchery">Hatchery</option>
              <option value="outdoors / field">Outdoors / Field</option>
              <option value="hatchery and field">Hatchery and Field</option>
              <option value="weir / river">Weir / River</option>
              <option value="boat / watercraft">Boat / Watercraft</option>
              <option value="warehouse / shop">Warehouse / Shop</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Describe Tasks or Position</div>
        <div className="helper" style={{ marginBottom: 10 }}>
          Describe what this employee does day-to-day. The more detail you give, the more accurate the JHA. You can speak or type.
        </div>
        <div className="voice-row">
          <textarea
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            placeholder="Example: Scott works at Lower Columbia River weirs operating counting equipment, working near fast-moving water, handling live fish, driving trucks on forest roads..."
          />
          <button className={`mic-btn${listening ? " on" : ""}`} onClick={listening ? stop : start} title="Toggle voice input">
            {listening ? "🔴" : "🎤"}
          </button>
        </div>
        {listening && <div className="listening-label">Listening... speak now, then tap to stop.</div>}
      </div>

      {status && (
        <div className={`status${result ? " done" : ""}`}>
          {loading && <span className="spinner" />}
          {status}
        </div>
      )}

      <button className="btn-primary" onClick={generate} disabled={loading}>
        {loading ? "Generating JHA..." : "Generate JHA with AI"}
      </button>

      {result && (
        <div className="preview">
          <h3>Preview: {result.rows?.length} Hazard Categories</h3>
          {result.rows?.map((row, i) => (
            <div className="jha-row-preview" key={i}>
              <div className="jha-row-title">{row.general}</div>
              <div className="jha-sub"><strong>Hazards and Consequences:</strong>
                <ul>{row.hazards.map((h, j) => <li key={j}>{h}</li>)}</ul>
              </div>
              <div className="jha-sub"><strong>Controls:</strong>
                <ul>{row.controls.map((c, j) => <li key={j}>{c}</li>)}</ul>
              </div>
              <div style={{ display: "flex", gap: 16 }}>
                <div className="jha-sub" style={{ flex: 1 }}>
                  <strong>PPE:</strong>
                  <div className="chip-row">{row.ppe.map((p, j) => <span key={j} className="chip">{p}</span>)}</div>
                </div>
                <div className="jha-sub" style={{ flex: 1 }}>
                  <strong>Training:</strong>
                  <div className="chip-row">{row.training.map((t, j) => <span key={j} className="chip">{t}</span>)}</div>
                </div>
              </div>
            </div>
          ))}
          <button className="btn-pdf" onClick={openPDF}>🖨 Print / Save JHA as PDF</button>
        </div>
      )}
    </>
  );
}

// ─── Committee View ───────────────────────────────────────────────────────────
function CommitteeView({ setView, personnel, addPersonnel }) {
  const now = new Date();
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const [month, setMonth] = useState(months[now.getMonth()]);
  const [year, setYear] = useState(String(now.getFullYear()));
  const [meetingDate, setMeetingDate] = useState(now.toLocaleDateString("en-US"));
  const [facility, setFacility] = useState("");
  const [chairperson, setChairperson] = useState("");
  const [voice, setVoice] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState(null);

  const { listening, start, stop } = useSpeech((t) => setVoice((v) => (v ? v + " " : "") + t));

  const generate = async () => {
    if (!voice && !facility) return alert("Please describe the meeting details.");
    setLoading(true);
    setResult(null);
    setStatus("Parsing meeting details...");
    try {
      const sys = `You are a Washington State Department of Fish and Wildlife safety coordinator.
Parse the user's safety meeting notes and return ONLY valid JSON with no markdown fences, no preamble.
Shape:
{
  "facility": "string or empty",
  "chairperson": "string or empty",
  "employeeMembers": "comma-separated full names",
  "mgmtMembers": "comma-separated full names (supervisors/managers) or empty",
  "absentMembers": "comma-separated names or empty",
  "oldBusiness": [{"item":"string","status":"string","assigned":"string"}],
  "newBusiness": [{"item":"string","resolution":"string","assigned":"string"}],
  "accidentReview": "full description of any accidents or injuries: what happened, actions taken, investigation status",
  "otherBusiness": "training completed, safety reminders, notices, etc.",
  "referredItems": [{"item":"string","resolution":"string","barriers":"string"}],
  "nextMeeting": "string or empty"
}
Use plain professional language. No em dashes. If uncertain about management vs employee, put in employeeMembers.`;

      const usr = `Period: ${month} ${year}
Facility: ${facility || "not specified"}
Chairperson: ${chairperson || "not specified"}
Previously known personnel: ${personnel.join(", ") || "none on file"}
Meeting notes from user:
${voice}`;

      const data = await callClaude(sys, usr);
      if (data.facility && !facility) setFacility(data.facility);
      if (data.chairperson && !chairperson) setChairperson(data.chairperson);
      setResult(data);
      setStatus("Minutes generated. Review below and print when ready.");

      const names = [
        ...(data.employeeMembers || "").split(","),
        ...(data.mgmtMembers || "").split(","),
        data.chairperson || "",
      ].map((n) => n.trim()).filter(Boolean);
      addPersonnel(names);
    } catch (e) {
      console.error(e);
      setStatus("Error: " + e.message);
    }
    setLoading(false);
  };

  const openPDF = () => {
    const html = generateCommitteePDF({ ...result, month, year, meetingDate, facility, chairperson });
    const w = window.open("", "_blank");
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 700);
  };

  return (
    <>
      <button className="back-btn" onClick={() => setView("home")}>← Back</button>
      <div className="sec-label">📋 Safety Committee Minutes</div>

      <div className="card">
        <div className="card-title">Meeting Info</div>
        <div className="fr3">
          <div className="fg">
            <label>Month</label>
            <select value={month} onChange={(e) => setMonth(e.target.value)}>
              {months.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="fg">
            <label>Year</label>
            <input value={year} onChange={(e) => setYear(e.target.value)} />
          </div>
          <div className="fg">
            <label>Meeting Date (editable)</label>
            <input value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
          </div>
        </div>
        <div className="fr2">
          <div className="fg">
            <label>Facility</label>
            <input value={facility} onChange={(e) => setFacility(e.target.value)} placeholder="e.g. Leavenworth NFH, Region 6 Office" />
          </div>
          <div className="fg">
            <label>Chairperson</label>
            <input value={chairperson} onChange={(e) => setChairperson(e.target.value)} placeholder="Name" />
            {personnel.length > 0 && (
              <div className="pers-row">
                {personnel.slice(0, 5).map((p) => (
                  <button key={p} className="pers-chip" onClick={() => setChairperson(p)}>{p}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Describe the Meeting</div>
        <div className="helper" style={{ marginBottom: 10 }}>
          Tell me who attended, old business status, new hazards or issues, any injuries, training completed, and next meeting date. Speak naturally or type.
        </div>
        <div className="voice-row">
          <textarea
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            placeholder="Example: John Smith, Sarah Jones, and Mike Davis attended. Old business: the broken ladder in bay 3 has been fixed, that was John's item. New business: the eyewash station near incubation is expired, Sarah will replace it by next month. We had an injury last week, Tom slipped on wet concrete near the raceways, he is okay, we are adding anti-slip mats and the incident report is filed. Next meeting is July 15th."
            style={{ minHeight: 120 }}
          />
          <button className={`mic-btn${listening ? " on" : ""}`} onClick={listening ? stop : start} title="Toggle voice input">
            {listening ? "🔴" : "🎤"}
          </button>
        </div>
        {listening && <div className="listening-label">Listening... speak now, then tap to stop.</div>}

        {personnel.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div className="helper">Known personnel (tap to add to notes):</div>
            <div className="pers-row" style={{ marginTop: 6 }}>
              {personnel.map((p) => (
                <button key={p} className="pers-chip" onClick={() => setVoice((v) => (v ? v + ", " : "") + p)}>{p}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {status && (
        <div className={`status${result ? " done" : ""}`}>
          {loading && <span className="spinner" />}
          {status}
        </div>
      )}

      <button className="btn-primary" onClick={generate} disabled={loading}>
        {loading ? "Generating Minutes..." : "Generate Safety Committee Minutes"}
      </button>

      {result && (
        <div className="preview">
          <h3>{month} {year} Safety Committee Notes — Preview</h3>

          <div style={{ fontSize: 13, color: G.muted, marginBottom: 14 }}>
            <strong style={{ color: G.text }}>Employees:</strong> {result.employeeMembers || "—"}
            {result.mgmtMembers && <> &nbsp;|&nbsp; <strong style={{ color: G.text }}>Management:</strong> {result.mgmtMembers}</>}
          </div>

          {result.oldBusiness?.length > 0 && (
            <div className="comm-block">
              <div className="comm-block-title">Old Business</div>
              {result.oldBusiness.map((r, i) => (
                <div key={i} className="comm-item">
                  <div className="comm-item-main">{r.item}</div>
                  <div className="comm-item-sub">Status: {r.status}{r.assigned ? ` | Assigned: ${r.assigned}` : ""}</div>
                </div>
              ))}
            </div>
          )}

          {result.newBusiness?.length > 0 && (
            <div className="comm-block">
              <div className="comm-block-title">New Business</div>
              {result.newBusiness.map((r, i) => (
                <div key={i} className="comm-item">
                  <div className="comm-item-main">{r.item}</div>
                  <div className="comm-item-sub">Resolution: {r.resolution}{r.assigned ? ` | Assigned: ${r.assigned}` : ""}</div>
                </div>
              ))}
            </div>
          )}

          {result.accidentReview && (
            <div className="comm-block">
              <div className="comm-block-title">Accident / Incident Review</div>
              <div className="comm-item incident">
                <div className="comm-item-main">{result.accidentReview}</div>
              </div>
            </div>
          )}

          {result.otherBusiness && (
            <div className="comm-block">
              <div className="comm-block-title">Other Business</div>
              <div className="comm-item">
                <div className="comm-item-main">{result.otherBusiness}</div>
              </div>
            </div>
          )}

          {result.nextMeeting && (
            <div style={{ fontSize: 13, color: G.muted, marginTop: 10 }}>
              <strong style={{ color: G.text }}>Next meeting:</strong> {result.nextMeeting}
            </div>
          )}

          <button className="btn-pdf" onClick={openPDF}>🖨 Print / Save Minutes as PDF</button>
        </div>
      )}
    </>
  );
}
