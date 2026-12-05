import { useState } from "react";
import { MapPin, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { browserTimeZone, COUNTRIES, countryZones, US_STATES, zoneLabel } from "@/lib/journal/tradingSessions";

export default function TimeZoneSelector({ value, onChange }: { value: string; onChange: (zone: string) => void }) {
  const [country, setCountry] = useState(() => COUNTRIES.find(item => item.timezones.includes(value as typeof item.timezones[number]))?.id ?? "US");
  const [state, setState] = useState("");
  const available = countryZones(country, state);
  const zones = available.includes(value) ? available : [value, ...available];
  function changeCountry(next: string) { setCountry(next as typeof country); setState(""); const first = countryZones(next)[0]; if (first) onChange(first); }
  function changeState(next: string) { setState(next); const first = countryZones("US", next)[0]; if (first) onChange(first); }
  function detect() { const zone = browserTimeZone(); setCountry(COUNTRIES.find(item => item.timezones.includes(zone as typeof item.timezones[number]))?.id ?? "US"); setState(""); onChange(zone); }
  return <div className="space-y-3 border-b border-border pb-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><MapPin className="h-4 w-4 text-primary" />Your trading time zone</h3><Button variant="ghost" size="sm" onClick={detect}><LocateFixed className="mr-1.5 h-4 w-4" />Use device time</Button></div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="min-w-0"><p className="mb-1.5 text-xs text-muted-foreground">Country</p><Select value={country} onValueChange={changeCountry}><SelectTrigger aria-label="Trading country"><SelectValue /></SelectTrigger><SelectContent>{COUNTRIES.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div>
      {country === "US" && <div className="min-w-0"><p className="mb-1.5 text-xs text-muted-foreground">State</p><Select value={state} onValueChange={changeState}><SelectTrigger aria-label="Trading state"><SelectValue placeholder="Choose state" /></SelectTrigger><SelectContent>{US_STATES.map(item => <SelectItem key={item.name} value={item.name}>{item.name}</SelectItem>)}</SelectContent></Select></div>}
      <div className={`min-w-0 ${country !== "US" ? "sm:col-span-2" : ""}`}><p className="mb-1.5 text-xs text-muted-foreground">City / time zone</p><Select value={value} onValueChange={onChange}><SelectTrigger aria-label="Trading time zone" className="h-auto min-h-10 [&>span]:text-left [&>span]:whitespace-normal"><SelectValue /></SelectTrigger><SelectContent>{zones.map(zone => <SelectItem key={zone} value={zone}>{zoneLabel(zone)}</SelectItem>)}</SelectContent></Select></div>
    </div>
    <p className="text-xs text-muted-foreground">{value} · Daylight saving adjusts automatically. States and countries with multiple zones need the correct city or region.</p>
  </div>;
}
