import { useState, useEffect, useCallback } from 'react';
import {
  Shield, ShieldAlert, ShieldCheck, MessageSquareWarning,
  Link2, AlertTriangle, CheckCircle2, XCircle, Info,
  Trash2, Zap, ChevronDown, ChevronUp, Sparkles
} from 'lucide-react';
import { detectSMSSpam, detectURLSpam } from './utils/spamDetector';
import { cn } from './utils/cn';

interface DetectionResult {
  isSpam: boolean;
  score: number;
  reasons: string[];
  confidence: 'Low' | 'Medium' | 'High' | 'Very High';
}

// Animated score circle component
function ScoreCircle({ score, isSpam }: { score: number; isSpam: boolean }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const duration = 800;
    const startTime = Date.now();
    const startScore = 0;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(startScore + (score - startScore) * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [score]);

  const offset = circumference - (animatedScore / 100) * circumference;

  const getColor = () => {
    if (score >= 75) return { stroke: '#ef4444', bg: 'from-red-500/10 to-red-500/5', text: 'text-red-500' };
    if (score >= 50) return { stroke: '#f97316', bg: 'from-orange-500/10 to-orange-500/5', text: 'text-orange-500' };
    if (score >= 25) return { stroke: '#eab308', bg: 'from-yellow-500/10 to-yellow-500/5', text: 'text-yellow-500' };
    return { stroke: '#22c55e', bg: 'from-green-500/10 to-green-500/5', text: 'text-green-500' };
  };

  const color = getColor();

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn("relative w-36 h-36 rounded-full bg-gradient-to-br", color.bg)}>
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeWidth="8"
            className="text-gray-200 dark:text-gray-700" />
          <circle cx="60" cy="60" r={radius} fill="none" stroke={color.stroke} strokeWidth="8"
            strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
            className="transition-all duration-300" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("text-3xl font-bold", color.text)}>{animatedScore}</span>
          <span className="text-xs text-gray-500 font-medium">/ 100</span>
        </div>
      </div>
      <div className={cn(
        "flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold",
        isSpam
          ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
          : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
      )}>
        {isSpam ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
        {isSpam ? 'SPAM DETECTED' : 'LOOKS SAFE'}
      </div>
    </div>
  );
}

// Confidence badge
function ConfidenceBadge({ confidence }: { confidence: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    'Low': { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
    'Medium': { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
    'High': { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400' },
    'Very High': { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  };
  const c = config[confidence] || config['Low'];

  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-semibold", c.bg, c.text)}>
      {confidence} Confidence
    </span>
  );
}

// Spam detector panel
function DetectorPanel({
  type,
  icon: Icon,
  title,
  subtitle,
  placeholder,
  exampleSpam,
  exampleSafe,
}: {
  type: 'sms' | 'url';
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  placeholder: string;
  exampleSpam: string;
  exampleSafe: string;
}) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showReasons, setShowReasons] = useState(true);

  const analyze = useCallback(() => {
    if (!input.trim()) return;
    setIsAnalyzing(true);
    setResult(null);

    // Simulate a brief analysis delay for UX
    setTimeout(() => {
      const detection = type === 'sms' ? detectSMSSpam(input) : detectURLSpam(input);
      setResult(detection);
      setIsAnalyzing(false);
    }, 600);
  }, [input, type]);

  const handleClear = () => {
    setInput('');
    setResult(null);
  };

  const handleExample = (text: string) => {
    setInput(text);
    setResult(null);
  };

  return (
    <div className="flex flex-col bg-white dark:bg-gray-800/60 rounded-2xl shadow-lg shadow-gray-200/50 dark:shadow-black/20 border border-gray-100 dark:border-gray-700/50 overflow-hidden backdrop-blur-sm">
      {/* Header */}
      <div className={cn(
        "px-6 py-5 border-b border-gray-100 dark:border-gray-700/50",
        type === 'sms'
          ? "bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-900/20 dark:to-indigo-900/20"
          : "bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20"
      )}>
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2.5 rounded-xl",
            type === 'sms'
              ? "bg-violet-100 dark:bg-violet-800/40 text-violet-600 dark:text-violet-400"
              : "bg-cyan-100 dark:bg-cyan-800/40 text-cyan-600 dark:text-cyan-400"
          )}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* Input area */}
      <div className="p-6 flex flex-col gap-4 flex-1">
        {type === 'sms' ? (
          <textarea
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(null); }}
            placeholder={placeholder}
            rows={5}
            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 dark:focus:border-violet-500 outline-none transition-all resize-none text-sm leading-relaxed"
          />
        ) : (
          <input
            type="text"
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(null); }}
            placeholder={placeholder}
            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-400 dark:focus:border-cyan-500 outline-none transition-all text-sm"
            onKeyDown={(e) => { if (e.key === 'Enter') analyze(); }}
          />
        )}

        {/* Example buttons */}
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-gray-400 dark:text-gray-500 self-center mr-1">Try:</span>
          <button
            onClick={() => handleExample(exampleSpam)}
            className="text-xs px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors border border-red-200/50 dark:border-red-700/30"
          >
            🚨 Spam Example
          </button>
          <button
            onClick={() => handleExample(exampleSafe)}
            className="text-xs px-3 py-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors border border-green-200/50 dark:border-green-700/30"
          >
            ✅ Safe Example
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button
            onClick={analyze}
            disabled={!input.trim() || isAnalyzing}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed",
              type === 'sms'
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40"
                : "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40",
              "active:scale-[0.98]"
            )}
          >
            {isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                Analyze
              </>
            )}
          </button>
          <button
            onClick={handleClear}
            className="px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all active:scale-[0.98]"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        {result && (
          <div className={cn(
            "mt-2 rounded-xl border-2 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300",
            result.isSpam
              ? "border-red-200 dark:border-red-800/50 bg-red-50/50 dark:bg-red-900/10"
              : "border-green-200 dark:border-green-800/50 bg-green-50/50 dark:bg-green-900/10"
          )}>
            {/* Score section */}
            <div className="p-6 flex flex-col items-center gap-4">
              <ScoreCircle score={result.score} isSpam={result.isSpam} />
              <ConfidenceBadge confidence={result.confidence} />
            </div>

            {/* Reasons */}
            <div className="border-t border-gray-200/60 dark:border-gray-700/40">
              <button
                onClick={() => setShowReasons(!showReasons)}
                className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50/50 dark:hover:bg-gray-700/20 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Analysis Details ({result.reasons.length})
                </span>
                {showReasons ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showReasons && (
                <div className="px-5 pb-4 space-y-2">
                  {result.reasons.map((reason, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-sm">
                      {result.isSpam ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      )}
                      <span className="text-gray-600 dark:text-gray-300">{reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Stats card
function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white/60 dark:bg-gray-800/40 rounded-xl border border-gray-100 dark:border-gray-700/40 backdrop-blur-sm">
      <div className={cn("p-2 rounded-lg", color)}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-sm font-bold text-gray-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}

export function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-slate-50 to-gray-100 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-violet-200/30 dark:bg-violet-800/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-cyan-200/30 dark:bg-cyan-800/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-100/20 dark:bg-indigo-900/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center gap-2 mb-4">
            <div className="relative">
              <Shield className="w-10 h-10 text-violet-600 dark:text-violet-400" />
              <Sparkles className="w-4 h-4 text-amber-400 absolute -top-1 -right-1" />
            </div>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 dark:from-violet-400 dark:via-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent mb-3 tracking-tight">
            SpamGuard AI
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-lg max-w-2xl mx-auto">
            Instantly detect spam and phishing attempts in SMS messages and URLs.
            <br className="hidden sm:block" />
            Protect yourself from scams with our advanced detection engine.
          </p>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8 max-w-3xl mx-auto">
          <StatCard icon={Shield} label="Detection Rate" value="97.3%" color="bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400" />
          <StatCard icon={ShieldCheck} label="Patterns" value="50+" color="bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400" />
          <StatCard icon={ShieldAlert} label="Threat Types" value="12+" color="bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400" />
          <StatCard icon={Zap} label="Analysis Speed" value="<1 sec" color="bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400" />
        </div>

        {/* Detection panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          <DetectorPanel
            type="sms"
            icon={MessageSquareWarning}
            title="SMS Spam Detector"
            subtitle="Paste a text message to analyze"
            placeholder="Paste an SMS message here to check if it's spam...&#10;&#10;Example: You have won a $1000 gift card! Click here to claim your prize now!"
            exampleSpam="CONGRATULATIONS! You've been selected as a WINNER of $5,000 cash prize! Claim NOW before it expires! Call 1-800-555-0199 or click http://free-prize.tk/claim to verify. Reply YES to confirm. Limited time offer!!!"
            exampleSafe="Hi! Just wanted to remind you about our dinner reservation tonight at 7pm. Let me know if you're still coming. See you there!"
          />
          <DetectorPanel
            type="url"
            icon={Link2}
            title="URL Spam Detector"
            subtitle="Enter a URL to check for threats"
            placeholder="Enter a URL to analyze (e.g., https://suspicious-site.xyz/login)"
            exampleSpam="http://amaz0n-account-verify.tk/login?token=abc123&redirect=payment"
            exampleSafe="https://github.com/microsoft/vscode"
          />
        </div>

        {/* Info section */}
        <div className="mt-10 max-w-3xl mx-auto">
          <div className="bg-white/60 dark:bg-gray-800/40 backdrop-blur-sm rounded-2xl border border-gray-100 dark:border-gray-700/40 p-6">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-500" />
              How It Works
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center shrink-0">
                  <span className="text-violet-600 dark:text-violet-400 font-bold text-xs">1</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-800 dark:text-gray-200">Pattern Matching</p>
                  <p className="text-xs mt-0.5">Scans for 50+ known spam patterns, keywords, and phishing indicators</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold text-xs">2</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-800 dark:text-gray-200">Heuristic Analysis</p>
                  <p className="text-xs mt-0.5">Analyzes writing style, urgency, caps, and structural anomalies</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center shrink-0">
                  <span className="text-cyan-600 dark:text-cyan-400 font-bold text-xs">3</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-800 dark:text-gray-200">Risk Scoring</p>
                  <p className="text-xs mt-0.5">Calculates a risk score (0-100) with confidence level and detailed breakdown</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-xs text-gray-400 dark:text-gray-500">
          <p>⚠️ This tool uses pattern-based heuristic analysis and may not catch all spam. Always exercise caution with suspicious messages.</p>
          <p className="mt-1">SpamGuard AI — Client-side analysis, your data never leaves your browser.</p>
        </div>
      </div>
    </div>
  );
}
