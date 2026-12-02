import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building, Calendar, Globe, TrendingUp, TrendingDown, AlertCircle, Newspaper, DollarSign } from 'lucide-react';
import { CENTRAL_BANK_VERIFIED_AS_OF, VERIFIED_CENTRAL_BANKS } from "@/lib/centralBankData";

interface CentralBankEvent {
  id: string;
  bank: 'Federal Reserve' | 'ECB' | 'Bank of England' | 'Bank of Japan' | 'RBA' | 'SNB' | 'Bank of Canada' | 'RBNZ';
  country: string;
  currency: string;
  headline: string;
  description: string;
  type: 'Rate Decision' | 'Speech' | 'Minutes' | 'Policy Statement' | 'Economic Projection' | 'Press Conference';
  importance: 'High' | 'Medium' | 'Low';
  marketImpact: 'Bullish' | 'Bearish' | 'Neutral';
  timestamp: string;
  source: string;
  affectedPairs: string[];
  previousRate?: number;
  newRate?: number;
  nextMeetingDate?: string;
  keyPoints: string[];
  sourceUrl: string;
  vote?: string;
}

const fetchCentralBankNews = async (): Promise<CentralBankEvent[]> =>
  VERIFIED_CENTRAL_BANKS.map((b, i) => {
    const last = b.recentChanges[0];
    const prev = b.recentChanges[1];
    const moved = last && last.change !== 0;
    return {
      id: String(i + 1),
      bank: b.shortName as CentralBankEvent["bank"],
      country: b.country,
      currency: b.currency,
      headline: b.latest.title,
      description: b.guidance,
      type: 'Rate Decision' as const,
      importance: 'High' as const,
      // Stance of the decision itself, not a price forecast
      marketImpact: (b.latest.tone === 'hawkish' ? 'Bullish' : b.latest.tone === 'dovish' ? 'Bearish' : 'Neutral') as CentralBankEvent['marketImpact'],
      timestamp: `${b.latest.date}T12:00:00Z`,
      source: b.centralBank,
      sourceUrl: b.latest.link,
      affectedPairs: b.affectedPairs,
      previousRate: moved ? +(last.rate - last.change).toFixed(2) : prev?.rate ?? last?.rate,
      newRate: b.currentRate,
      nextMeetingDate: b.nextMeeting ?? undefined,
      keyPoints: b.latest.keyPoints,
      vote: b.latest.vote,
    };
  });

const CentralBankNewsTracker = () => {
  const [selectedBank, setSelectedBank] = useState<string>('All');
  const [selectedImportance, setSelectedImportance] = useState<string>('All');

  const { data: events, isLoading, error } = useQuery({
    queryKey: ['centralBankNews'],
    queryFn: fetchCentralBankNews,
    staleTime: Infinity,
  });

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case 'Bullish':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'Bearish':
        return <TrendingDown className="w-4 h-4 text-red-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'Bullish':
        return 'text-green-400 border-green-400/20 bg-green-400/10';
      case 'Bearish':
        return 'text-red-400 border-red-400/20 bg-red-400/10';
      default:
        return 'text-yellow-400 border-yellow-400/20 bg-yellow-400/10';
    }
  };

  const getImportanceColor = (importance: string) => {
    switch (importance) {
      case 'High':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'Medium':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Low':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      default:
        return 'bg-gray-500/20 text-muted-foreground border-gray-500/30';
    }
  };

  const getBankFlag = (bank: string) => {
    const flags: { [key: string]: string } = {
      'Federal Reserve': '🇺🇸',
      'ECB': '🇪🇺',
      'Bank of England': '🇬🇧',
      'Bank of Japan': '🇯🇵',
      'RBA': '🇦🇺',
      'SNB': '🇨🇭',
      'Bank of Canada': '🇨🇦',
      'RBNZ': '🇳🇿'
    };
    return flags[bank] || '🏛️';
  };

  const filteredEvents = events?.filter(event => {
    const matchesBank = selectedBank === 'All' || event.bank === selectedBank;
    const matchesImportance = selectedImportance === 'All' || event.importance === selectedImportance;
    return matchesBank && matchesImportance;
  }) || [];

  const uniqueBanks = Array.from(new Set(events?.map(e => e.bank) || []));

  if (isLoading) {
    return (
      <Card className="bg-gray-900/50 border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Building className="w-5 h-5" />
            Central Bank News Tracker
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-gray-900/50 border-border">
        <CardContent className="p-6">
          <div className="text-red-400 text-center">Failed to load central bank news</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gray-900/50 border-border">
      <CardHeader>
        <CardTitle className="text-foreground flex items-center gap-2">
          <Building className="w-5 h-5 text-blue-400" />
          Central Bank News Tracker
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          Latest official decision from each bank, checked against its website
        </p>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="space-x-2">
            <span className="text-sm text-muted-foreground">Central Bank:</span>
            <Button
              variant={selectedBank === 'All' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedBank('All')}
              className="text-xs"
            >
              All
            </Button>
            {uniqueBanks.map(bank => (
              <Button
                key={bank}
                variant={selectedBank === bank ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedBank(bank)}
                className="text-xs"
              >
                {getBankFlag(bank)} {bank.split(' ').pop()}
              </Button>
            ))}
          </div>
          <div className="space-x-2">
            <span className="text-sm text-muted-foreground">Importance:</span>
            {['All', 'High', 'Medium', 'Low'].map(importance => (
              <Button
                key={importance}
                variant={selectedImportance === importance ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedImportance(importance)}
                className="text-xs"
              >
                {importance}
              </Button>
            ))}
          </div>
        </div>

        {/* Events Feed */}
        <div className="space-y-4">
          {filteredEvents.map(event => (
            <div
              key={event.id}
              className="bg-muted/50 border border-border/50 rounded-lg p-4 hover:bg-muted/70 transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{getBankFlag(event.bank)}</span>
                    <Badge className={getImportanceColor(event.importance)}>
                      {event.importance} Impact
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      <DollarSign className="w-3 h-3 mr-1" />
                      {event.type}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(event.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                  <h3 className="text-foreground font-medium text-sm mb-2 leading-relaxed">
                    {event.headline}
                  </h3>
                  <p className="text-muted-foreground text-xs mb-3 leading-relaxed">
                    {event.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Currency:</span>
                    <Badge variant="outline" className="text-xs font-mono">
                      {event.currency}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Impact:</span>
                    <Badge className={`${getImpactColor(event.marketImpact)} text-xs`}>
                      {getImpactIcon(event.marketImpact)}
                      <span className="ml-1">{event.marketImpact}</span>
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Vote:</span>
                    <span className="text-xs font-medium text-foreground">{event.vote ?? "Not stated"}</span>
                  </div>
                </div>
              </div>

              {/* Key Points */}
              <div className="mb-4">
                <h4 className="text-foreground text-xs font-medium mb-2">Key Points:</h4>
                <ul className="space-y-1">
                  {event.keyPoints.map((point, index) => (
                    <li key={index} className="text-xs text-muted-foreground flex items-start">
                      <span className="w-1 h-1 bg-blue-400 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Official source */}
              <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" className="mb-4 inline-block text-xs text-blue-400 hover:underline">
                Read the official statement ({event.source})
              </a>

              {/* Affected Pairs & Next Meeting */}
              <div className="flex items-center justify-between text-xs border-t border-border/30 pt-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-muted-foreground">Affected Pairs:</span>
                  {event.affectedPairs.slice(0, 4).map(pair => (
                    <Badge key={pair} variant="outline" className="text-xs font-mono bg-accent/30">
                      {pair}
                    </Badge>
                  ))}
                </div>
                {event.nextMeetingDate && (
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    <span>Next: {new Date(`${event.nextMeetingDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {filteredEvents.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No events match the selected filters
          </div>
        )}

        {/* Live Update Indicator */}
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground pt-4 border-t border-border mt-6">
          <span>Verified against official central bank websites on {new Date(`${CENTRAL_BANK_VERIFIED_AS_OF}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default CentralBankNewsTracker;