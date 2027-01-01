// Reads one N-PORT filing (the SEC's fund holdings report) into plain data.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ENTITIES[name])
    .trim();

const text = (block, tag) => {
  const match = block.match(new RegExp(`<(?:\\w+:)?${tag}>([^<]*)<`));
  return match ? decode(match[1]) : "";
};
const attribute = (block, tag, name = "value") => {
  const match = block.match(new RegExp(`<(?:\\w+:)?${tag}\\s[^>]*?${name}="([^"]*)"`));
  return match ? decode(match[1]) : "";
};

const real = (value) => (/^(n\/?a|none|null|0*)$/i.test(value) ? "" : value);

export function isIsin(value) {
  return /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(value);
}

export function parseHeader(xml) {
  return {
    registrant: real(text(xml, "regName")),
    series: real(text(xml, "seriesName")),
    // repPdDate is the day the holdings are from. repPdEnd is only the end of
    // the fund's financial year.
    date: text(xml, "repPdDate"),
    netAssets: Number(text(xml, "netAssets")) || 0,
  };
}

// How big a contract is, which its market value doesn't say: a swap worth 2% of
// a fund can stand for 30% of it.
function parseContract(whole) {
  const info = whole.match(/<(?:\w+:)?derivativeInfo>([\s\S]*?)<\/(?:\w+:)?derivativeInfo>/)?.[1] ?? "";
  const number = (tag) => {
    const value = Number(text(info, tag).replace(/,/g, "") || NaN);
    return Number.isFinite(value) ? value : null;
  };
  return {
    // FUT, SWP, OPT, FWD and so on.
    kind: info.match(/derivCat="(\w+)"/)?.[1] ?? "",
    // DE follows stocks, DFE currencies, DIR interest rates, DCO commodities.
    market: text(whole, "assetCat") || attribute(whole, "assetConditional", "assetCat"),
    notional: number("notionalAmt"),
    currency: info.match(/<(?:\w+:)?notionalAmt>[^<]*<\/(?:\w+:)?notionalAmt>\s*<(?:\w+:)?curCd>(\w+)</)?.[1] ?? "",
    side: text(info, "payOffProf") || text(info, "writtenOrPur"),
    option: text(info, "putOrCall"),
    shares: number("shareNo"),
    strike: number("exercisePrice"),
  };
}

export function parseHoldings(xml) {
  const holdings = [];
  for (const [, whole] of xml.matchAll(
    /<(?:\w+:)?invstOrSec>([\s\S]*?)<\/(?:\w+:)?invstOrSec>/g
  )) {
    // A swap or option names the security it follows inside derivativeInfo.
    // That is not the same as owning it, so it is never read as the holding's ID.
    const isDerivative = /<(?:\w+:)?derivativeInfo>/.test(whole);
    const block = whole.replace(
      /<(?:\w+:)?derivativeInfo>[\s\S]*?<\/(?:\w+:)?derivativeInfo>/g,
      ""
    );
    const weight = Number(text(block, "pctVal") || NaN);
    const isin = attribute(block, "isin").toUpperCase();
    const cusip = real(text(block, "cusip").toUpperCase());

    holdings.push({
      name: real(text(block, "name")) || real(text(block, "title")),
      title: real(text(block, "title")),
      isin: !isDerivative && isIsin(isin) ? isin : "",
      cusip: !isDerivative && /^[A-Z0-9]{9}$/.test(cusip) ? cusip : "",
      ticker: isDerivative ? "" : real(attribute(block, "ticker").toUpperCase()),
      lei: real(text(block, "lei")),
      weight: Number.isFinite(weight) ? weight : null,
      asset: isDerivative
        ? "DERIVATIVE"
        : text(block, "assetCat") || attribute(block, "assetConditional", "assetCat"),
      issuer: text(block, "issuerCat") || attribute(block, "issuerConditional", "issuerCat"),
      ...(isDerivative && { contract: parseContract(whole) }),
    });
  }
  return holdings;
}
