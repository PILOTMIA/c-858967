
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import MarketAnalysis from "./pages/MarketAnalysis";
import COTAnalysis from "./pages/COTAnalysis";
import Education from "./pages/Education";
import Community from "./pages/Community";
import Tools from "./pages/Tools";
import Compounding from "./pages/Compounding";
import Journal from "./pages/Journal";
import SharedJournalReport from "./pages/SharedJournalReport";
import Profile from "./pages/Profile";
import CentralBankRates from "./pages/CentralBankRates";
import EconomicRadar from "./pages/EconomicRadar";
import EconomicCalendar from "./pages/EconomicCalendar";
import News from "./pages/News";
import Auth from "./pages/Auth";
import PasswordRecovery from "./pages/PasswordRecovery";
import Charts from "./pages/Charts";
import RiskDisclaimer from "./pages/RiskDisclaimer";
import Metals from "./pages/Metals";
import SentimentMatrix from "./pages/SentimentMatrix";
import CurrencyFlow from "./pages/CurrencyFlow";
import VixWatch from "./pages/VixWatch";
import WeeklyPlaybookPage from "./pages/WeeklyPlaybook";
import AppNavigation from "./components/AppNavigation";
import TradingViewBanner from "./components/TradingViewBanner";
import TermsAgreementModal from "./components/TermsAgreementModal";
import FirstTimeUserTutorial from "./components/FirstTimeUserTutorial";
import PageTransition from "./components/PageTransition";
import ScrollToTop from "./components/ScrollToTop";
import FeedRefreshSchedule from "./components/FeedRefreshSchedule";

// Global data policy: every API-backed query refreshes at least every 10 minutes.
const TEN_MIN = 1000 * 60 * 10;
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: TEN_MIN,
      gcTime: TEN_MIN * 3,
      refetchInterval: TEN_MIN,
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <FeedRefreshSchedule />
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <div className="min-h-screen bg-background relative">
            <div className="app-ambient-bg" aria-hidden="true" />
            <TradingViewBanner />
            <div className="pt-[46px] lg:pl-[72px]">
              <TermsAgreementModal />
              <FirstTimeUserTutorial />
              <AppNavigation />
              <ScrollToTop />
              <Routes>
                <Route path="/" element={<PageTransition><Index /></PageTransition>} />
                <Route path="/market-analysis" element={<PageTransition><MarketAnalysis /></PageTransition>} />
                <Route path="/weekly-playbook" element={<PageTransition><WeeklyPlaybookPage /></PageTransition>} />
                <Route path="/cot-analysis" element={<PageTransition><COTAnalysis /></PageTransition>} />
                <Route path="/economic-radar" element={<PageTransition><EconomicRadar /></PageTransition>} />
                <Route path="/economic-calendar" element={<PageTransition><EconomicCalendar /></PageTransition>} />
                <Route path="/news" element={<PageTransition><News /></PageTransition>} />
                <Route path="/education" element={<PageTransition><Education /></PageTransition>} />
                <Route path="/community" element={<PageTransition><Community /></PageTransition>} />
                <Route path="/tools" element={<PageTransition><Tools /></PageTransition>} />
                <Route path="/compounding" element={<PageTransition><Compounding /></PageTransition>} />
                <Route path="/journal/shared/:token" element={<PageTransition><SharedJournalReport /></PageTransition>} />
                <Route path="/journal/*" element={<PageTransition><Journal /></PageTransition>} />
                <Route path="/central-bank-rates" element={<PageTransition><CentralBankRates /></PageTransition>} />
                <Route path="/profile" element={<PageTransition><Profile /></PageTransition>} />
                <Route path="/auth" element={<PageTransition><Auth /></PageTransition>} />
                <Route path="/forgot-password" element={<PasswordRecovery />} />
                <Route path="/reset-password" element={<PasswordRecovery reset />} />
                <Route path="/charts" element={<PageTransition><Charts /></PageTransition>} />
                <Route path="/metals" element={<PageTransition><Metals /></PageTransition>} />
                <Route path="/sentiment-matrix" element={<PageTransition><SentimentMatrix /></PageTransition>} />
                <Route path="/currency-flow" element={<PageTransition><CurrencyFlow /></PageTransition>} />
                <Route path="/vix-watch" element={<PageTransition><VixWatch /></PageTransition>} />
                <Route path="/risk-disclaimer" element={<PageTransition><RiskDisclaimer /></PageTransition>} />
              </Routes>
            </div>
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
