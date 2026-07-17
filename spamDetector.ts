// SMS Spam Detection
interface SpamResult {
  isSpam: boolean;
  score: number; // 0-100
  reasons: string[];
  confidence: 'Low' | 'Medium' | 'High' | 'Very High';
}

const SPAM_KEYWORDS = [
  'win', 'winner', 'won', 'prize', 'congratulations', 'congrats',
  'free', 'claim', 'urgent', 'act now', 'limited time', 'offer',
  'click here', 'subscribe', 'cash', 'money', 'dollar', 'reward',
  'gift card', 'gift', 'lottery', 'jackpot', 'selected', 'chosen',
  'exclusive', 'deal', 'discount', 'sale', 'buy now', 'order now',
  'credit card', 'bank account', 'verify', 'verification', 'confirm',
  'password', 'ssn', 'social security', 'account suspended',
  'account locked', 'unauthorized', 'suspicious activity',
  'nigeria', 'prince', 'inheritance', 'million dollars',
  'wire transfer', 'western union', 'bitcoin', 'crypto',
  'investment opportunity', 'guaranteed return', 'risk free',
  'no obligation', 'unsubscribe', 'opt out', 'stop to',
  'text back', 'reply to', 'call now', 'toll free',
  'viagra', 'pharmacy', 'weight loss', 'diet pill',
  'make money', 'work from home', 'earn extra', 'income',
  'loan', 'debt', 'mortgage', 'insurance',
  'you have been', 'you are selected', 'you won',
  'dear customer', 'dear user', 'dear winner',
  'expires', 'expiring', 'hurry', 'don\'t miss',
  'amazing', 'incredible', 'unbelievable',
  'click below', 'tap here', 'open link',
  'otp', 'pin code', 'security code',
];

const PHISHING_PATTERNS = [
  /\b\d{1,3}%\s*off\b/i,
  /\$\d+[,.]?\d*\s*(cash|free|prize|reward)/i,
  /\bcall\s+\d{10,}/i,
  /\btext\s+\w+\s+to\s+\d+/i,
  /\breply\s+(yes|y|stop|1)\b/i,
  /\b(www\.|http|https).*\.(tk|ml|ga|cf|gq|xyz|top|buzz|click)\b/i,
  /bit\.ly|tinyurl|shorturl|t\.co|goo\.gl|ow\.ly/i,
  /\b\d+\s*(cr|lakh|lakhs|crore|crores)\b/i,
  /!{2,}/,
  /\bfree\b.*\bfree\b/i,
  /\bWIN\b|\bFREE\b|\bURGENT\b|\bCLAIM\b/,
];

const LEGITIMATE_PATTERNS = [
  /\b(otp|one.time.password)\b.*\b\d{4,8}\b/i,
  /\byour (order|delivery|package|shipment)\b/i,
  /\bappointment\b.*\b(scheduled|confirmed|reminder)\b/i,
  /\bthank you for (your )?purchase\b/i,
  /\bscheduled for\b/i,
];

export function detectSMSSpam(message: string): SpamResult {
  if (!message.trim()) {
    return { isSpam: false, score: 0, reasons: [], confidence: 'Low' };
  }

  const reasons: string[] = [];
  let score = 0;
  const lowerMessage = message.toLowerCase();

  // Check for spam keywords
  let keywordCount = 0;
  const foundKeywords: string[] = [];
  for (const keyword of SPAM_KEYWORDS) {
    if (lowerMessage.includes(keyword.toLowerCase())) {
      keywordCount++;
      if (foundKeywords.length < 5) foundKeywords.push(keyword);
    }
  }
  if (keywordCount > 0) {
    score += Math.min(keywordCount * 8, 40);
    reasons.push(`Contains spam keywords: ${foundKeywords.join(', ')}${keywordCount > 5 ? ` (+${keywordCount - 5} more)` : ''}`);
  }

  // Check phishing patterns
  let patternCount = 0;
  for (const pattern of PHISHING_PATTERNS) {
    if (pattern.test(message)) {
      patternCount++;
    }
  }
  if (patternCount > 0) {
    score += patternCount * 10;
    reasons.push(`Matches ${patternCount} suspicious pattern(s)`);
  }

  // Check for excessive caps
  const capsRatio = (message.replace(/[^A-Z]/g, '').length) / Math.max(message.replace(/\s/g, '').length, 1);
  if (capsRatio > 0.5 && message.length > 10) {
    score += 15;
    reasons.push('Excessive use of capital letters');
  }

  // Check for excessive exclamation/question marks
  const exclamationCount = (message.match(/!/g) || []).length;
  if (exclamationCount > 2) {
    score += 10;
    reasons.push('Excessive exclamation marks');
  }

  // Check for phone numbers in suspicious context
  const phonePattern = /\b\d{10,}\b|\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/;
  if (phonePattern.test(message) && keywordCount > 1) {
    score += 10;
    reasons.push('Contains phone number with spam keywords');
  }

  // Check for URLs
  const urlPattern = /https?:\/\/[^\s]+|www\.[^\s]+/gi;
  const urls = message.match(urlPattern);
  if (urls && urls.length > 0) {
    score += 8;
    reasons.push('Contains URL links');

    // Check for suspicious TLDs
    const suspiciousTLDs = /\.(tk|ml|ga|cf|gq|xyz|top|buzz|click|loan|work|date)\b/i;
    if (urls.some(u => suspiciousTLDs.test(u))) {
      score += 15;
      reasons.push('Contains suspicious domain extension');
    }
  }

  // Check for currency symbols
  if (/[\$£€₹]\s*\d+/.test(message) && keywordCount > 0) {
    score += 10;
    reasons.push('Contains monetary amounts with spam context');
  }

  // Check message length (very short with links = suspicious)
  if (message.length < 50 && urls && urls.length > 0) {
    score += 10;
    reasons.push('Short message with URL (common spam pattern)');
  }

  // Reduce score for legitimate patterns
  for (const pattern of LEGITIMATE_PATTERNS) {
    if (pattern.test(message)) {
      score -= 15;
      reasons.push('Contains legitimate message pattern (reduced score)');
      break;
    }
  }

  // Check for urgency language
  const urgencyWords = ['urgent', 'immediately', 'right now', 'act now', 'asap', 'hurry', 'last chance', 'final notice', 'expires today'];
  const urgencyCount = urgencyWords.filter(w => lowerMessage.includes(w)).length;
  if (urgencyCount > 0) {
    score += urgencyCount * 8;
    reasons.push('Uses urgency/pressure language');
  }

  // Normalize score
  score = Math.max(0, Math.min(100, score));

  let confidence: SpamResult['confidence'] = 'Low';
  if (score >= 75) confidence = 'Very High';
  else if (score >= 50) confidence = 'High';
  else if (score >= 25) confidence = 'Medium';

  return {
    isSpam: score >= 40,
    score,
    reasons: reasons.length > 0 ? reasons : ['No spam indicators detected'],
    confidence,
  };
}

// URL Spam Detection
const SUSPICIOUS_URL_PATTERNS = [
  { pattern: /\.(tk|ml|ga|cf|gq)$/i, reason: 'Uses free/suspicious top-level domain', weight: 20 },
  { pattern: /\.(xyz|top|buzz|click|loan|work|date|stream|download|racing|review|accountant|science|party|gdn|bid)$/i, reason: 'Uses commonly abused TLD', weight: 15 },
  { pattern: /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, reason: 'Uses raw IP address instead of domain name', weight: 25 },
  { pattern: /bit\.ly|tinyurl|shorturl|t\.co|goo\.gl|ow\.ly|is\.gd|v\.gd|buff\.ly|j\.mp|rb\.gy/i, reason: 'Uses URL shortening service (can hide malicious URLs)', weight: 15 },
  { pattern: /@/, reason: 'Contains @ symbol (potential phishing redirect)', weight: 20 },
  { pattern: /login|signin|sign-in|account|verify|secure|update|confirm|banking|paypal|apple|microsoft|google|amazon|facebook|netflix/i, reason: 'Contains brand/login-related keywords (potential phishing)', weight: 15 },
  { pattern: /[a-z0-9]{20,}\./i, reason: 'Contains unusually long subdomain (obfuscation technique)', weight: 12 },
  { pattern: /https?:\/\/[^/]*-[^/]*-[^/]*-[^/]*\./i, reason: 'Excessive hyphens in domain name', weight: 10 },
  { pattern: /\.(exe|zip|rar|bat|cmd|scr|msi|dll|js|vbs|ps1)$/i, reason: 'Links to potentially dangerous file type', weight: 25 },
  { pattern: /[а-яА-Я]|xn--/i, reason: 'Contains internationalized/punycode domain (possible homograph attack)', weight: 18 },
  { pattern: /https?:\/\/[^/]*\.[^/]*\.[^/]*\.[^/]*\.[^/]*\./i, reason: 'Excessive number of subdomains', weight: 12 },
  { pattern: /(%[0-9a-f]{2}){3,}/i, reason: 'Contains URL encoding (potential obfuscation)', weight: 10 },
  { pattern: /\bfree\b|\bwin\b|\bprize\b|\blottery\b|\bclaim\b/i, reason: 'URL contains spam keywords', weight: 15 },
  { pattern: /https?:\/\/\d+\//i, reason: 'Uses numeric domain or encoded redirect', weight: 15 },
  { pattern: /port[=:]\d+|:\d{4,5}\//i, reason: 'Uses non-standard port number', weight: 12 },
];

const SAFE_DOMAINS = [
  'google.com', 'youtube.com', 'facebook.com', 'twitter.com', 'x.com',
  'instagram.com', 'linkedin.com', 'github.com', 'stackoverflow.com',
  'wikipedia.org', 'amazon.com', 'apple.com', 'microsoft.com',
  'reddit.com', 'netflix.com', 'spotify.com', 'medium.com',
  'nytimes.com', 'bbc.com', 'cnn.com', 'forbes.com',
  'walmart.com', 'ebay.com', 'paypal.com', 'stripe.com',
  'notion.so', 'figma.com', 'vercel.app', 'netlify.app',
  'cloudflare.com', 'aws.amazon.com',
];

export function detectURLSpam(url: string): SpamResult {
  if (!url.trim()) {
    return { isSpam: false, score: 0, reasons: [], confidence: 'Low' };
  }

  // Add protocol if missing
  let processedUrl = url.trim();
  if (!/^https?:\/\//i.test(processedUrl)) {
    processedUrl = 'http://' + processedUrl;
  }

  const reasons: string[] = [];
  let score = 0;

  // Try to parse URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(processedUrl);
  } catch {
    return {
      isSpam: true,
      score: 70,
      reasons: ['Invalid URL format - potentially malformed intentionally'],
      confidence: 'High',
    };
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  // Check if it's a known safe domain
  const isSafe = SAFE_DOMAINS.some(safe => hostname === safe || hostname.endsWith('.' + safe));
  if (isSafe) {
    // Still check for phishing patterns on known domains
    const hasAtSign = /@/.test(url);
    if (hasAtSign) {
      return {
        isSpam: true,
        score: 65,
        reasons: ['Contains @ symbol which can redirect away from the visible domain'],
        confidence: 'High',
      };
    }
    return {
      isSpam: false,
      score: 5,
      reasons: ['Recognized as a well-known legitimate domain'],
      confidence: 'Low',
    };
  }

  // Check HTTP vs HTTPS
  if (parsedUrl.protocol === 'http:') {
    score += 10;
    reasons.push('Uses HTTP instead of HTTPS (no encryption)');
  }

  // Check suspicious patterns
  for (const { pattern, reason, weight } of SUSPICIOUS_URL_PATTERNS) {
    if (pattern.test(processedUrl)) {
      score += weight;
      reasons.push(reason);
    }
  }

  // Check domain length
  if (hostname.length > 30) {
    score += 8;
    reasons.push('Unusually long domain name');
  }

  // Check for typosquatting common domains
  const typoSquatPatterns = [
    /g[o0]{2}gle|go+gle|googl[e3]/i,
    /faceb[o0]{2}k|facebo+k/i,
    /amaz[o0]n|amaz+on/i,
    /payp[a@]l|p[a@]ypal/i,
    /appl[e3]|app1e/i,
    /micr[o0]s[o0]ft/i,
    /netfl[i1]x/i,
  ];

  for (const typo of typoSquatPatterns) {
    if (typo.test(hostname) && !isSafe) {
      score += 20;
      reasons.push('Domain appears to impersonate a well-known brand (typosquatting)');
      break;
    }
  }

  // Check for suspicious path elements
  const path = parsedUrl.pathname + parsedUrl.search;
  if (/redirect|redir|goto|forward|link|track/i.test(path)) {
    score += 8;
    reasons.push('URL path suggests redirect/tracking');
  }

  // Check query string for suspicious parameters
  if (/token|session|auth|key|pass/i.test(parsedUrl.search)) {
    score += 8;
    reasons.push('Query parameters contain sensitive-looking tokens');
  }

  // Normalize score
  score = Math.max(0, Math.min(100, score));

  let confidence: SpamResult['confidence'] = 'Low';
  if (score >= 75) confidence = 'Very High';
  else if (score >= 50) confidence = 'High';
  else if (score >= 25) confidence = 'Medium';

  return {
    isSpam: score >= 40,
    score,
    reasons: reasons.length > 0 ? reasons : ['No suspicious indicators detected'],
    confidence,
  };
}
