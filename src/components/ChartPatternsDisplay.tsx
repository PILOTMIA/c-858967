import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, BookOpen, TrendingDown, TrendingUp } from "lucide-react";

interface ChartPattern {
  name: string;
  type: "bullish" | "bearish" | "neutral";
  description: string;
  howToTrade: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  points: string;
}

interface ChartPatternsDisplayProps {
  tradingStyle: "conservative" | "moderate" | "aggressive";
}

const ALL_PATTERNS: ChartPattern[] = [
  { name: "Double Bottom", type: "bullish", description: "A potential reversal after two lows form at approximately the same level.", howToTrade: "Watch for a break above the neckline. A protective stop is commonly placed below the second bottom.", difficulty: "beginner", points: "4,30 16,14 28,28 40,12 52,30 66,18 92,6" },
  { name: "Head and Shoulders", type: "bearish", description: "A potential reversal with a central peak above two lower peaks.", howToTrade: "Watch for a break below the neckline. The projected objective is often compared with the head-to-neckline distance.", difficulty: "intermediate", points: "4,32 18,18 30,28 44,8 56,28 70,18 92,34" },
  { name: "Bull Flag", type: "bullish", description: "A continuation pattern with a strong advance followed by a consolidation.", howToTrade: "Watch for a break above the flag's upper boundary. Avoid treating the pattern as confirmed before that break.", difficulty: "beginner", points: "4,34 20,26 36,8 50,14 62,20 74,16 92,4" },
  { name: "Ascending Triangle", type: "bullish", description: "A continuation pattern with flat resistance and rising support.", howToTrade: "Watch for a breakout above resistance. A stop is commonly placed below the most recent swing low.", difficulty: "intermediate", points: "4,32 18,18 32,28 48,18 62,24 78,18 92,6" },
  { name: "Descending Triangle", type: "bearish", description: "A continuation pattern with flat support and declining resistance.", howToTrade: "Watch for a break below support. A stop is commonly placed above the most recent swing high.", difficulty: "intermediate", points: "4,8 18,26 32,16 48,28 62,22 78,30 92,36" },
  { name: "Wedge Pattern", type: "neutral", description: "Converging trendlines show compression before a potential breakout.", howToTrade: "Wait for the breakout direction rather than assuming it. Rising and falling wedges can behave differently.", difficulty: "advanced", points: "4,34 20,10 34,28 48,16 62,24 76,20 92,22" },
  { name: "Cup and Handle", type: "bullish", description: "A rounded recovery followed by a smaller consolidation known as the handle.", howToTrade: "Watch for a break above the handle's resistance. The pattern is incomplete while price remains below it.", difficulty: "advanced", points: "4,8 16,24 30,32 46,32 60,24 70,10 78,14 84,16 92,5" },
  { name: "Triple Top", type: "bearish", description: "A potential reversal after three peaks form near the same resistance.", howToTrade: "Watch for a break below support. Three touches alone do not confirm a reversal.", difficulty: "intermediate", points: "4,34 16,12 28,30 42,12 56,30 70,12 92,34" },
];

function PatternIcon({ type }: { type: ChartPattern["type"] }) {
  if (type === "bullish") return <TrendingUp className="h-4 w-4 text-success" />;
  if (type === "bearish") return <TrendingDown className="h-4 w-4 text-destructive" />;
  return <AlertTriangle className="h-4 w-4 text-muted-foreground" />;
}

function PatternSketch({ pattern }: { pattern: ChartPattern }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/25 p-3" aria-label={`${pattern.name} illustrative schematic`} role="img">
      <svg viewBox="0 0 96 40" className="h-24 w-full text-primary" aria-hidden="true">
        <path d="M0 10H96 M0 20H96 M0 30H96" stroke="hsl(var(--border) / 0.55)" strokeWidth="0.45" fill="none" />
        <polyline points={pattern.points} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p className="text-center text-[10px] uppercase tracking-wider text-muted-foreground">Illustrative schematic</p>
    </div>
  );
}

const ChartPatternsDisplay = ({ tradingStyle }: ChartPatternsDisplayProps) => {
  const patterns = ALL_PATTERNS.filter(pattern => {
    if (tradingStyle === "conservative") return pattern.difficulty === "beginner" && pattern.type === "bullish";
    if (tradingStyle === "moderate") return pattern.difficulty !== "advanced";
    return true;
  });

  return (
    <div>
      <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {patterns.map(pattern => (
          <Card key={pattern.name} className="h-full overflow-hidden rounded-2xl border-border/70 bg-background/45 shadow-none transition-colors hover:border-primary/40">
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg"><PatternIcon type={pattern.type} />{pattern.name}</CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className={pattern.type === "bullish" ? "border-success/30 bg-success/10 text-success" : pattern.type === "bearish" ? "border-destructive/30 bg-destructive/10 text-destructive" : "text-muted-foreground"}>{pattern.type}</Badge>
                  <Badge variant="secondary" className="capitalize">{pattern.difficulty}</Badge>
                </div>
              </div>
              <CardDescription className="text-sm leading-relaxed">{pattern.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PatternSketch pattern={pattern} />
              <div className="rounded-xl bg-muted/40 p-3">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground"><BookOpen className="h-3.5 w-3.5 text-primary" /> What to watch</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pattern.howToTrade}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">Original educational schematics, not live price charts. Confirm every idea independently and use appropriate risk management.</p>
    </div>
  );
};

export default ChartPatternsDisplay;
