// The token radar's model (radar-2-loglog): one snapshot of the protocol universe in,
// one ranked board out.
//
// The board ranks every rankable pre-token protocol in the snapshot: the 40 on the
// house watchlist (the floor, never a ceiling) plus every other pre-token protocol
// that is not a wrapped, staked or bridged product of a token that already trades
// — 198 rows in this snapshot.
// Live-token protocols are kept apart and shown as the market's own values, never
// mixed into the ranked board.
//
// Implied value follows ONLY from the snapshot's own figures, fitted on the
// snapshot's own traded tokens:
//
//   log(mcap_usd) = 6.965 + 0.522 * log(tvl_usd)     (OLS on 128 live tokens)
//   implied_value_usd = exp(6.965 + 0.522 * ln(tvl_usd))
//
// Why this shape, and what was deliberately NOT fitted (measured 2026-11-29):
// - Median absolute log error predicting a live token's mcap: log-log 1.213
//   in-sample, 1.223 leave-one-out; the kit starter's flat 0.25 x TVL scores 1.591.
//   The slope is sublinear: a bigger TVL earns a lower multiple.
// - Excluding CEX tokens the fit is log(mcap) = 7.788 + 0.472*log(TVL), median
//   error 1.197; excluding CEX + bridges it is 8.485 + 0.429*log(TVL), error 1.164;
//   excluding the 5 largest mcaps it is 6.927 + 0.514*log(TVL), error 1.185. The
//   slope moves (0.43-0.52) but the shape and the error stay close, so the
//   full-sample fit (n=128, the most data) is the one used, and the exclusion
//   table is stated in the dashboard and README instead of hidden.
// - Category medians were tested and rejected: 1.212 in-sample but 1.71
//   leave-one-out — they memorise small categories, they do not generalise.
// - Growth (change_7d) and age (listed_at) were tested and dropped: their
//   correlation with log(mcap/TVL) is -0.149 and -0.004, and chain count is
//   -0.02. No growth tilt, no maturity multiplier: the dashboard shows change_7d
//   and age as display fields only, and says so. The starter's growth/maturity
//   multipliers are therefore 1.0 here — no adjustment, by evidence, not by
//   omission.
// - Stablecoin issuers cannot be separated from the snapshot's ten fields (no
//   stablecoin flag, no token type), so no separate stablecoin exclusion was
//   invented; the CEX/bridge exclusions above are the ones the fields support.
//
// What the number means: "implied mcap from TVL, calibrated on 128 traded
// tokens". It is the entry's own claim about what a token would be worth IF the
// protocol issued one and IF its TVL-multiple behaved like the traded cohort's.
// It is not a prediction that a token will launch, when, or what it will be
// worth. Launch likelihood is unknown — the snapshot carries no signal for it —
// and the dashboard says so on every row. No protocol name is ever special-cased:
// the same function scores every row.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, fitted on the snapshot's own live tokens. */
export interface ModelConstants {
  /** Intercept of log(mcap) = intercept + slope * log(TVL). */
  log_intercept: number;
  /** Slope of log(mcap) = intercept + slope * log(TVL). */
  log_slope: number;
  /** Live tokens with mcap > 0 the fit was trained on. */
  fitted_n: number;
  /** Median absolute log error, in-sample, on those tokens. */
  fitted_median_abs_log_error: number;
  /** Median absolute log error, leave-one-out, on those tokens. */
  loo_median_abs_log_error: number;
  /** Same error for the kit starter's flat 0.25 x TVL, for comparison. */
  starter_median_abs_log_error: number;
}

export const MODEL: ModelConstants = {
  log_intercept: 6.965,
  log_slope: 0.522,
  fitted_n: 128,
  fitted_median_abs_log_error: 1.213,
  loo_median_abs_log_error: 1.223,
  starter_median_abs_log_error: 1.591,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-2-loglog';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  /** Effective multiple actually applied: implied_value_usd / tvl_usd. */
  effective_multiple: number;
  model: {
    log_intercept: number;
    log_slope: number;
    fitted_n: number;
    /** Display only: change_7d does not affect rank (corr -0.149). */
    growth_pct: number;
    /** Always 1: no growth adjustment, by evidence. */
    growth_multiplier: number;
    /** Always 1: no age adjustment, by evidence. */
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  effective_multiple: number;
  watchlist: boolean;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** One traded token, compact, for the dashboard's nearest-peer lookup. */
export interface CompRow {
  slug: string;
  name: string;
  category: string | null;
  tvl_usd: number;
  mcap_usd: number;
}

/** Everything the dashboard needs: the board, the live set, comps, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
  comps: CompRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The implied value one protocol gets under the log-log model, plus display fields. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { implied: number; multiple: number; growthPct: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const growthPct = Math.min(120, Math.max(-60, finite(protocol.change_7d, 0)));
  const implied = Math.max(1, Math.round(Math.exp(model.log_intercept + model.log_slope * Math.log(protocol.tvl_usd))));
  return { implied, multiple: implied / protocol.tvl_usd, growthPct, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Whether a protocol is one the board may rank: pre-token, and not a wrapped,
 * staked or bridged product of a token that already trades. This mirrors the
 * house watchlist rule, using only the snapshot's ten fields (DefiLlama's
 * parentProtocol is not among them): not a CEX, not a Bridge / Canonical
 * Bridge / Liquid Staking / Liquid Restaking / Restaked BTC product, no whole
 * word wrapped/staked/staking in the name, no exchange name at the start, and
 * no version marker. Without this, the top of the board would be WBTC, Binance
 * staked ETH and USDT0 — the exact products the brief names as off-limits.
 */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;
export function isRankable(p: SnapshotProtocol): boolean {
  return (
    isPreToken(p) &&
    !EXCLUDED_CATEGORIES.has(p.category ?? '') &&
    !WRAPPED_WORD.test(p.name) &&
    !EXCHANGE_PREFIX.test(p.name) &&
    !VERSIONED.test(p.name)
  );
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The headline sentence's figures: how many watchlist slugs, how many rows, how many live protocols. */
export interface BoardSummary {
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug on it is ranked.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol, at any TVL — the
  // board is the whole rankable universe (198 rows here), not a top-160 cut.
  // A chosen protocol stays chosen; nothing below the floor replaces a watchlist row.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const { implied, multiple, growthPct, age } = impliedValue(p, snapshot.as_of, model);
    return { p, implied, multiple, growthPct, age };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    implied_value_usd: s.implied,
    effective_multiple: Math.round(s.multiple * 10000) / 10000,
    model: {
      log_intercept: model.log_intercept,
      log_slope: model.log_slope,
      fitted_n: model.fitted_n,
      growth_pct: s.growthPct,
      growth_multiplier: 1,
      maturity_multiplier: 1,
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** An example position size, from the protocol's own TVL — an example, never a recommendation. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply an example $${capital} of USDC to ${name} on ${chain} (an example size, not a recommendation) and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide an example $${capital} of liquidity to ${name}'s main pool on ${chain} (an example size, not a recommendation) and keep the position open.`;
  if (c.includes('bridge')) return `Bridge an example $${capital} of USDC to ${chain} through ${name} (an example size, not a recommendation) and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake an example $${capital} of the chain's staking asset through ${name} (an example size, not a recommendation) and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit an example $${capital} of USDC as margin on ${name} (an example size, not a recommendation) and open one small hedge.`;
  if (c.includes('prediction')) return `Fund an example $${capital} and place one market position on ${name} (an example size, not a recommendation).`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit an example $${capital} into a ${name} vault on ${chain} (an example size, not a recommendation) and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit an example $${capital} of the stable asset through ${name} on ${chain} (an example size, not a recommendation).`;
  if (c.includes('rwa')) return `Mint an example $${capital} of the protocol's yield asset on ${chain} (an example size, not a recommendation) and hold it.`;
  if (c.includes('insurance')) return `Buy an example $${capital} of cover from ${name} on ${chain} (an example size, not a recommendation) and keep the policy.`;
  return `Deposit an example $${capital} of USDC into ${name} on ${chain} (an example size, not a recommendation) and keep the position open.`;
}

/**
 * A protocol's farm plan: six steps. It is a research-and-use checklist, not a
 * promise: the snapshot carries no evidence that using a protocol earns a token
 * or an airdrop, and no launch is promised or predicted anywhere in this entry.
 * Steps are derived from the protocol's own record (category, chains, TVL, age),
 * never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const action = actionFor(p, capital, chain);
  const secondChain =
    p.chains.length > 1
      ? `Repeat the same action on ${p.chains[1]} so activity spans more than one chain.`
      : `Repeat the action in a later week so activity spans more than one week.`;
  return [
    {
      text: `First check ${p.name}'s own site and docs that it still records no token, and use only links it publishes. The snapshot records no token; it does not prove there is none.`,
      cost: 'nothing to check',
      time: '10 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital as the example, and a few dollars of gas`,
      time: '15 minutes to set up',
    },
    {
      text: secondChain,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position over several weeks so activity spans more than one snapshot. No qualifying window is published, so no exact hold period is claimed.`,
      cost: `the $${capital} stays in the position as the example`,
      time: 'several weeks',
    },
    {
      text: `Before claiming anything, open the protocol's own points or rewards page and claim only from the link it publishes; never pay to claim.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Remember: no launch is promised or predicted, the token may never exist, and the deposit is at smart-contract risk. Log the wallet, dates and every transaction so you can unwind the position.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** Every traded token with mcap > 0, compact, for the dashboard's nearest-peer lookup. */
export function compRows(snapshot: Snapshot): CompRow[] {
  return snapshot.protocols
    .filter((p) => p.mcap_usd !== null && p.mcap_usd > 0)
    .map((p) => ({ slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd! }))
    .sort((a, b) => b.mcap_usd - a.mcap_usd);
}

/** A board row's compact form for data.js. */
export function radarRow(row: BoardRow, watchlist: Set<string>): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    effective_multiple: row.effective_multiple,
    watchlist: watchlist.has(row.slug),
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const watch = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watch.has(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map((r) => radarRow(r, watch)),
    live,
    comps: compRows(snapshot),
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd) || p.tvl_usd <= 0) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a positive TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  if (board.length < 100 || board.length > 4000) return `the board has ${board.length} rows: the gate takes 100 to 4000`;
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
