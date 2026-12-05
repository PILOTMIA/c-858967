import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cleanTags } from "@/lib/journal/tradingInsights";

const SUGGESTED = ["Followed plan", "Breakout", "Pullback", "News trade", "Early entry", "Moved stop"];

export default function TradeTagEditor({ value, onChange, existing }: { value: string[]; onChange: (tags: string[]) => void; existing: string[] }) {
  const [custom, setCustom] = useState("");
  const selected = new Set(value.map(tag => tag.toLowerCase()));
  const suggestions = Array.from(new Set([...existing, ...SUGGESTED])).filter(tag => !selected.has(tag.toLowerCase())).slice(0, 12);
  function add(tag: string) {
    const next = cleanTags([...value, tag]);
    if (next.length > value.length || !selected.has(tag.trim().toLowerCase())) onChange(next);
    setCustom("");
  }
  return <div>
    <span className="text-sm font-semibold text-foreground">Custom tags</span>
    <div className="mt-2 flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-input bg-background p-2">
      {value.map(tag => <Badge key={tag} variant="secondary" className="gap-1 py-1"><span>{tag}</span><button type="button" aria-label={`Remove ${tag} tag`} className="rounded-sm hover:text-destructive focus:outline-none focus:ring-2 focus:ring-ring" onClick={() => onChange(value.filter(item => item !== tag))}><X className="h-3 w-3" /></button></Badge>)}
      {!value.length && <span className="px-1 text-xs text-muted-foreground">Choose a suggestion or create your own.</span>}
    </div>
    <div className="mt-2 flex gap-2"><Input aria-label="New custom tag" value={custom} maxLength={30} placeholder="Create a tag" onChange={event => setCustom(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); if (custom.trim()) add(custom); } }} /><Button type="button" variant="outline" disabled={!custom.trim() || value.length >= 20} onClick={() => add(custom)}><Plus className="mr-1 h-4 w-4" />Add</Button></div>
    {suggestions.length > 0 && <div className="mt-3 flex flex-wrap gap-2" aria-label="Suggested trade tags">{suggestions.map(tag => <Button key={tag} type="button" size="sm" variant="outline" disabled={value.length >= 20} onClick={() => add(tag)}><Plus className="mr-1 h-3 w-3" />{tag}</Button>)}</div>}
    <p className="mt-2 text-xs text-muted-foreground">Up to 20 tags, 30 characters each. Tags help compare your trading habits; they do not change trade results.</p>
  </div>;
}
