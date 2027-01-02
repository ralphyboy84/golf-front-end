import { getGreenFees } from "./api";
import "./greenFees.css";

const dayNames = {
  "mon,tue,wed,thu,fri,sat,sun": "All days",
  "mon,tue,wed,thu,fri": "Weekdays",
  "mon,tue,wed,thu": "Mon–Thu",
  "sat,sun": "Weekends",
};
const label = s => s.replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
const dayLabel = s => dayNames[s] || s.split(",").map(label).join(", ");
const dateLabel = (s, year = false) => new Date(s+"T12:00:00").toLocaleDateString("en-GB", {
  day:"numeric", month:"short", ...(year ? {year:"numeric"} : {})
});
const money = n => "£" + Number(n).toFixed(Number(n)%1 ? 2 : 0);
const clock = t => t.slice(0,5);
function timing(f) {
  if (f.time_from && f.time_to) return clock(f.time_from)+"–"+clock(f.time_to);
  if (f.time_from) return (f.time_from.endsWith(":01") ? "After " : "From ")+clock(f.time_from);
  if (f.time_to) return "Before "+clock(f.time_to);
  return "";
}
function playerLabel(f) {
  if (!f.max_players) return +f.min_players > 1 ? f.min_players+"+ players" : "";
  return (+f.min_players === +f.max_players ? f.min_players : f.min_players+"–"+f.max_players)+" players";
}
function element(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}
function showRates(parent, rows) {
  const notes = new Set();
  for (const f of rows) {
    const row = element(parent,"div","","gf-row");
    const copy = element(row,"div");
    const who = {uk_club_member:"UK club members",scottish_club_member:"Scottish club members",visitor:""}[f.eligibility] ?? label(f.eligibility);
    const kind = f.rate_type === "standard" ? "" : label(f.rate_type);
    const day = dayLabel(f.days_of_week);
    const titles = [who, kind, day === "All days" && (who || kind || playerLabel(f)) ? "" : day, timing(f), playerLabel(f)];
    element(copy,"strong",titles.filter(Boolean).join(" · "));
    const dates = f.date_from && f.date_to ? dateLabel(f.date_from)+" – "+dateLabel(f.date_to) : (f.season || "Season")+" · Confirm dates with club";
    element(copy,"small",f.holes+" holes · "+dates);
    element(row,"b",(+f.price_from ? "From " : "")+money(f.price)+(f.price_max != null ? "–"+money(f.price_max) : ""));
    if (f.notes) notes.add(f.notes);
  }
  for (const note of notes) element(parent,"div",note,"gf-meta");
}
export function renderGreenFees(host, rows, highlight = null) {
  host.replaceChildren();
  if (!rows.length) return;
  const box = element(host,"section","","tts-fees");
  const header = element(box,"header");
  element(header,"h3","Green fees · "+rows[0].fee_year);
  const urls = [...new Set(rows.map(f=>f.source_url).filter(s=>/^https?:\/\//i.test(s)))];
  if (urls.length === 1) {
    const link = element(header,"a","Club rates ↗");
    link.href = urls[0]; link.target="_blank"; link.rel="noopener noreferrer";
  }
  const main = [], more = [];
  for (const f of rows) {
    const regular = f.eligibility==="visitor" && f.rate_type==="standard" && !/shoulder|winter|spring/i.test(f.season || "");
    if (!highlight?.(f)) (regular ? main : more).push(f);
  }
  if (!main.length) main.push(...more.splice(0));
  main.sort((a,b)=>a.holes-b.holes || String(a.date_from).localeCompare(String(b.date_from)) || a.min_players-b.min_players || Number(a.days_of_week==="sat,sun")-Number(b.days_of_week==="sat,sun") || String(a.time_from||"").localeCompare(String(b.time_from||"")));
  const featured = highlight ? rows.filter(highlight) : [];
  if (featured.length) {
    const panel = element(box, "div", "", "tts-scottish-rates");
    element(panel, "h4", "Scottish Golf Rate");
    featured.sort((a, b) => Number(/^summer/i.test(b.season)) - Number(/^summer/i.test(a.season)));
    showRates(panel, featured);
    if (featured.length < rows.length) element(panel, "h4", "Other green fees");
  }
  showRates(box, main);
  if (more.length) {
    const details = element(box,"details");
    element(details,"summary","Other rates ("+more.length+")");
    showRates(details,more);
  }
  const footer = element(box,"footer","Prices per golfer. Subject to tee time availability and visitor restrictions. Confirm with the club before booking.");
  const dates = rows.map(f=>f.last_verified).filter(Boolean).sort();
  if (dates.length===rows.length && dates[0]===dates.at(-1)) element(footer,"span","Checked "+dateLabel(dates[0],true));
}
export async function loadGreenFees(host, courseId) {
  if (!host) return;
  try {
    const fees = await getGreenFees(courseId);
    if (host.isConnected && Array.isArray(fees)) renderGreenFees(host, fees);
  } catch (error) {
    host.replaceChildren();
    console.warn("Green fees unavailable",error);
  }
}
