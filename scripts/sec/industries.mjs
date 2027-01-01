// Plain-English groups for the SEC's four-digit industry (SIC) codes.
// These are our groupings of public codes, not the sector names fund companies
// license, and the codes describe what a company registered as.
const GROUPS = [
  ["Energy", [[1200, 1299], [1300, 1389], [2900, 2999], [4600, 4619], [4922, 4923], [5171, 5172], [6792, 6792]]],
  ["Health care", [[2830, 2836], [3826, 3826], [3840, 3851], [5047, 5047], [5122, 5122], [5912, 5912], [6324, 6324], [8000, 8099], [8731, 8734]]],
  ["Technology", [[3570, 3579], [3660, 3679], [3559, 3559], [3820, 3829], [5045, 5045], [5065, 5065], [7370, 7379]]],
  ["Communications and media", [[2710, 2741], [4800, 4899], [7310, 7319], [7810, 7841]]],
  ["Real estate", [[6500, 6599], [6798, 6798]]],
  ["Finance", [[6000, 6499], [6700, 6799]]],
  ["Utilities", [[4900, 4949], [4960, 4991]]],
  ["Retail and restaurants", [[5200, 5999]]],
  ["Food, drink and household goods", [[100, 299], [2000, 2199], [2840, 2844], [5140, 5159], [5180, 5190]]],
  ["Cars, clothing and leisure", [[2200, 2399], [2500, 2599], [3000, 3021], [3100, 3199], [3630, 3659], [3711, 3716], [3751, 3751], [3900, 3999], [7000, 7099], [7800, 7809], [7900, 7999]]],
  ["Materials", [[1000, 1099], [1400, 1499], [2400, 2499], [2600, 2699], [2800, 2829], [2850, 2899], [3022, 3099], [3200, 3399]]],
  ["Business and personal services", [[7200, 7369], [7380, 7799], [8100, 8730], [8740, 8999]]],
  ["Industry and transport", [[700, 999], [1500, 1799], [2700, 2799], [3400, 3999], [4000, 4799], [4950, 4959], [5000, 5199]]],
];

export function industryGroup(sic) {
  const code = Number(sic);
  if (!code) return null;
  for (const [name, ranges] of GROUPS) {
    if (ranges.some(([from, to]) => code >= from && code <= to)) return name;
  }
  return null;
}
