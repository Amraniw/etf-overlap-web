// Makes names from filings consistent: "APPLE INC" and "Apple Inc." both read
// "Apple", and "VANGUARD 500 INDEX FUND" reads "Vanguard 500 Index Fund".

const ACRONYMS = new Set(
  (
    "AT&T ETF ETFS ETN US USA USD U.S. S&P MSCI FTSE ESG SPDR REIT REITS TIPS QQQ AI IPO EV EAFE ADR GDR " +
    "NYSE CRSP ACWI EM EMU BNY JPM ARK BDC MLP ACM CVS UBS HSBC BP IBM KKR DTE PPL CMS NRG AES CSX " +
    "II III IV VI VII VIII IX XL PJSC PLC LLC LP NV SA AG SE AB ASA SPA BV KGAA NTT SK LG TDK NEC " +
    "JSC QSC PSC BHD TBK PCL SAB CV REIT DC FTSE NASDAQ-100 CBOE AAM DWS TCW WCM GMO MFS PGIM BMO RAFI PIMCO DFA CFRA"
  ).split(" ")
);
const SMALL = new Set(["and", "of", "the", "for", "in", "on", "to", "by", "at", "or", "de", "la", "del", "von"]);
// Ordinary words of three letters or fewer. Other short words are most likely initials.
const SHORT_WORDS = new Set(
  (
    "A AIR ALL DOW AMI ANN ART BAY BIG BIO BOX CAP CAR CO CON DAY DR DRY EL FAR FUN GAP GAS GO HOT ICE INC INN " +
    "KEY LAB LAW LOW LTD MAX MID MR NEW NON NOW OIL OLD ONE OUR OUT PAN PET PRO RED SAN SEA SEE SHI SKY " +
    "SUN TAX TEN TOP TOY TRI TWO UP WAR WAY WEB YOU ZOO"
  ).split(" ")
);

// Brands that put capitals in the middle.
const BRANDS = ["JPMorgan", "BetaBuilders", "iShares", "WisdomTree", "ProShares", "VanEck", "MidCap", "SmallCap", "LargeCap", "AllianceBernstein", "OneAscent", "FlexShares", "GraniteShares", "YieldMax", "TrueShares"];
const BRAND_PATTERN = new RegExp(`\\b(${BRANDS.join("|")})\\b`, "gi");
const brandCase = (text) =>
  text.replace(BRAND_PATTERN, (word) => BRANDS.find((brand) => brand.toLowerCase() === word.toLowerCase()));

const isAllCaps = (text) => /[A-Z]/.test(text) && !/[a-z]/.test(text);

function titleWord(word, isFirst) {
  const bare = word.replace(/^[("']+|[)"',.:;]+$/g, "");
  if (ACRONYMS.has(bare) || ACRONYMS.has(word)) return word;
  if (!isFirst && SMALL.has(bare.toLowerCase())) return word.toLowerCase();
  if (/\d/.test(bare)) return word;
  // U.S., J.M., and words without vowels are initials.
  if (/^([A-Z]\.)+[A-Z]?\.?$/.test(bare)) return word;
  if (bare.length > 1 && !/[AEIOUY]/.test(bare) && !/^(LTD|DR|MR|ST|JR|SR|MT)$/.test(bare)) return word;
  if (bare.length <= 3 && !SHORT_WORDS.has(bare) && !SMALL.has(bare.toLowerCase())) return word;
  return word.toLowerCase().replace(/(^|[("'])([a-z])/g, (_, before, letter) => before + letter.toUpperCase())
    // O'REILLY, but not MCDONALD'S.
    .replace(/'S\b/g, "'s")
    .replace(/\bMc([a-z])/g, (_, letter) => `Mc${letter.toUpperCase()}`);
}

export function titleCase(text) {
  if (!isAllCaps(text)) return text;
  // One short word in capitals is usually how the company writes it: AECOM.
  if (/^[A-Z]{2,5}$/.test(text)) return text;
  let first = true;
  return text
    .split(/(\s+|[-/])/)
    .map((part) => {
      if (!/[A-Z]/.test(part)) return part;
      const result = titleWord(part, first);
      first = false;
      return result;
    })
    .join("")
    .replace(/\bEX-/g, "ex-")
    .replace(BRAND_PATTERN, brandCase);
}

const LEGAL_ENDING =
  /[\s,]+(?:&\s*co|inc|incorporated|corp|corporation|co|cos|company|companies|ltd|limited|plc|llc|lp|l\.p|nv|n\.v|sa|s\.a|ag|se|ab|asa|a\/s|oyj|spa|s\.p\.a|kgaa|bhd|tbk|pcl|pjsc|qsc|jsc|sab de cv|the)\.?$/i;

// Words that no longer say which company it is once the ending is gone.
const NEEDS_ENDING = new Set(["southern", "the", "new", "first", "national", "american", "general", "global", "united", "international", "gap"]);

export function companyName(raw) {
  let name = raw.replace(/\s+/g, " ").trim();
  // Notes filers add at the end: "Coca-Cola Co/The", "Huntington Bancshares Inc/OH".
  name = name.replace(/\s*\/\s*[A-Za-z .]+\/?$/, (note) => (/^\s*\/\s*S$/i.test(note) ? note : ""));
  // Share classes and new-issue notes: the ticker already tells them apart.
  name = name.replace(/[\s,]+(?:class|cl|ser(?:ies)?)\.? [a-z]$/i, "").replace(/[\s,]+(?:common stock|ordinary shares|new)$/i, "");
  name = titleCase(name);

  for (;;) {
    const shorter = name.replace(LEGAL_ENDING, "").replace(/[\s,&]+$/, "");
    if (shorter === name || shorter.length < 2) break;
    if (NEEDS_ENDING.has(shorter.toLowerCase()) && shorter.toLowerCase() !== "gap") break;
    name = shorter;
  }
  return name.replace(/\.com$/i, "");
}

export function fundName(raw) {
  const plain = raw
    .replace(/\((?:R|SM|TM)\)|[®™℠]/gi, "")
    .replace(/(\d)SM\b/g, "$1")
    .replace(/\bS & P\b/g, "S&P")
    .replace(/\s+/g, " ")
    .trim();
  return titleCase(plain).replace(/,\s*Series 1$/i, "");
}
