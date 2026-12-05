import { getAllCountries } from "countries-and-timezones";

// Conventional forex activity windows, not exchange opening hours.
export const TRADING_SESSIONS = [
  { name: "London", zone: "Europe/London", open: 8, close: 17 },
  { name: "New York", zone: "America/New_York", open: 8, close: 17 },
  { name: "Asia", zone: "Asia/Tokyo", open: 9, close: 18 },
  { name: "Sydney", zone: "Australia/Sydney", open: 8, close: 17 },
] as const;

export function validTimeZone(zone: string) {
  try { new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(); return true; } catch { return false; }
}
export function browserTimeZone() { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; }
export function preferredTimeZone() {
  try { const saved = localStorage.getItem("journal-time-zone"); if (saved && validTimeZone(saved)) return saved; } catch { /* Storage may be disabled. */ }
  return browserTimeZone();
}
const formatters = new Map<string, Intl.DateTimeFormat>();
function parts(date: Date, zone: string) {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    formatters.set(zone, formatter);
  }
  const values = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day), hour: Number(values.hour), minute: Number(values.minute) };
}
export function localDate(date: Date, zone: string) {
  const p = parts(date, zone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}
export function localHour(date: Date, zone: string) { return parts(date, zone).hour; }
export function inTradingSession(date: Date, session: typeof TRADING_SESSIONS[number]) {
  const p = parts(date, session.zone);
  const day = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
  return day >= 1 && day <= 5 && p.hour >= session.open && p.hour < session.close;
}
// Convert a market-local opening/closing hour to an instant using date-specific IANA offsets.
export function sessionInstant(date: string, hour: number, zone: string) {
  const [year, month, day] = date.split("-").map(Number);
  const wall = Date.UTC(year, month - 1, day, hour);
  let instant = wall;
  for (let i = 0; i < 4; i++) {
    const p = parts(new Date(instant), zone);
    const correction = wall - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    instant += correction;
    if (!correction) break;
  }
  return new Date(instant);
}
export function sessionSchedule(date: string, zone: string) {
  const format = new Intl.DateTimeFormat("en-US", { timeZone: zone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
  return TRADING_SESSIONS.map(session => {
    const start = sessionInstant(date, session.open, session.zone);
    const end = sessionInstant(date, session.close, session.zone);
    return { ...session, start, end, hours: `${format.format(start)} – ${format.format(end)}` };
  });
}

// Split states intentionally offer more than one choice; city/region determines the actual zone.
const STATE_GROUPS: [string, string[]][] = [
  ["America/New_York", ["Connecticut", "Delaware", "Georgia", "Maine", "Maryland", "Massachusetts", "New Hampshire", "New Jersey", "New York", "North Carolina", "Ohio", "Pennsylvania", "Rhode Island", "South Carolina", "Vermont", "Virginia", "West Virginia", "District of Columbia"]],
  ["America/Chicago", ["Alabama", "Arkansas", "Illinois", "Iowa", "Louisiana", "Minnesota", "Mississippi", "Missouri", "Oklahoma", "Wisconsin"]],
  ["America/Denver", ["Colorado", "Montana", "New Mexico", "Utah", "Wyoming"]],
  ["America/Los_Angeles", ["California", "Nevada", "Washington"]],
  ["America/New_York|America/Chicago", ["Florida", "Kentucky", "Tennessee"]],
  ["America/Detroit|America/Menominee", ["Michigan"]],
  ["America/Indiana/Indianapolis|America/Indiana/Knox|America/Indiana/Tell_City", ["Indiana"]],
  ["America/Chicago|America/Denver", ["Kansas", "Nebraska", "North Dakota", "South Dakota", "Texas"]],
  ["America/Los_Angeles|America/Boise", ["Oregon"]],
  ["America/Boise|America/Los_Angeles", ["Idaho"]],
  ["America/Phoenix|America/Denver", ["Arizona"]],
  ["America/Anchorage|America/Adak", ["Alaska"]],
  ["Pacific/Honolulu", ["Hawaii"]],
];
export const US_STATES = STATE_GROUPS.flatMap(([zones, names]) => names.map(name => ({ name, zones: zones.split("|") }))).sort((a, b) => a.name.localeCompare(b.name));
export const COUNTRIES = Object.values(getAllCountries()).sort((a, b) => a.name.localeCompare(b.name));
export function countryZones(country: string, state = "") {
  const zones = country === "US" && state ? US_STATES.find(item => item.name === state)?.zones ?? [] : COUNTRIES.find(item => item.id === country)?.timezones ?? [];
  return Array.from(new Set(zones)).filter(validTimeZone);
}
export function zoneLabel(zone: string) {
  if (zone === "America/Phoenix") return "Phoenix · Arizona (except Navajo Nation)";
  if (zone === "America/Denver") return "Denver · Mountain / Navajo Nation";
  return zone.replace(/_/g, " ").split("/").slice(1).join(" · ") || zone;
}
