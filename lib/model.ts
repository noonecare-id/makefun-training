// One protocol record from the sealed snapshot.
export type Protocol = {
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
};

// The house supplies the watchlist; it is not inferred here.
export type Snapshot = {
  as_of: string;
  floor_usd: number;
  protocols: Protocol[];
  watchlist: string[];
};

// A candidate keeps every original snapshot field.
export type Row = Protocol & {
  rank: number;
  implied_value_usd: number;
  watchlist: boolean;
  launch_likelihood: string;
  farm_steps: string[];
};

// Errors describe calibration within the traded cohort only.
export type Fit = {
  intercept: number;
  slope: number;
  count: number;
  median_abs_log_error: number;
  loo_median_abs_log_error: number;
};

export function parseSnapshot(raw: string): Snapshot {
  const snapshot = JSON.parse(raw);

  if (!Array.isArray(snapshot.protocols) || !Array.isArray(snapshot.watchlist)) {
    throw Error('snapshot needs protocols and watchlist arrays');
  }

  const seen = new Set<string>();

  for (const protocol of snapshot.protocols) {
    if (
      !protocol ||
      typeof protocol.slug !== 'string' ||
      !protocol.slug ||
      seen.has(protocol.slug) ||
      typeof protocol.name !== 'string' ||
      !protocol.name.trim() ||
      !Number.isFinite(protocol.tvl_usd) ||
      protocol.tvl_usd <= 0 ||
      !Array.isArray(protocol.chains)
    ) {
      throw Error('invalid protocol or non-positive TVL');
    }

    seen.add(protocol.slug);
  }

  return snapshot;
}

// Use both middle observations for an even-sized sample.
function median(values: number[]): number {
  values.sort((a, b) => a - b);

  if (values.length % 2) {
    return values[(values.length - 1) / 2];
  }

  return (values[values.length / 2 - 1] + values[values.length / 2]) / 2;
}

// Retain the original summation order for byte-identical output.
function regression(x: number[], y: number[]) {
  const xMean = x.reduce((sum, value) => sum + value, 0) / x.length;
  const yMean = y.reduce((sum, value) => sum + value, 0) / y.length;
  const covariance = x.reduce(
    (sum, value, index) => sum + (value - xMean) * (y[index] - yMean),
    0,
  );
  const variance = x.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  const slope = covariance / variance;

  return {
    intercept: yMean - slope * xMean,
    slope,
  };
}

export function fitModel(protocols: Protocol[]): Fit {
  const traded = protocols.filter(
    protocol => protocol.mcap_usd !== null && protocol.mcap_usd > 0 && protocol.tvl_usd > 0,
  );
  const x = traded.map(protocol => Math.log(protocol.tvl_usd));
  const y = traded.map(protocol => Math.log(protocol.mcap_usd!));
  const fit = regression(x, y);
  const errors = traded.map(
    (_, index) => Math.abs(y[index] - (fit.intercept + fit.slope * x[index])),
  );
  const leaveOneOutErrors = traded.map((_, index) => {
    const remainingX = x.filter((_, other) => other !== index);
    const remainingY = y.filter((_, other) => other !== index);
    const heldOutFit = regression(remainingX, remainingY);

    return Math.abs(y[index] - (heldOutFit.intercept + heldOutFit.slope * x[index]));
  });

  return {
    ...fit,
    count: traded.length,
    median_abs_log_error: median(errors),
    loo_median_abs_log_error: median(leaveOneOutErrors),
  };
}

const excludedCategory = /^(bridge|canonical bridge|liquid staking|liquid restaking|restaked btc|cex)$/i;
const exchange = /^(binance|coinbase|bybit|kraken|bitget|okx|bitfinex|gemini)\b/i;
const version = /\s(?:v\d+(?:\.\d+)?|\d+\.\d+)$/i;
const product = /\b(?:wrapped|staked|staking)\b/i;

// Missing token metadata is not evidence that a launch will occur.
function eligible(protocol: Protocol): boolean {
  return (
    !protocol.gecko_id &&
    !protocol.symbol &&
    !excludedCategory.test(protocol.category || '') &&
    !exchange.test(protocol.name) &&
    !version.test(protocol.name) &&
    !product.test(protocol.name)
  );
}

// Preserve the original checklist wording and explicit example labels.
function farm(protocol: Protocol): string[] {
  const chain = protocol.chains.slice(0, 3).join(', ') || 'the supported network';
  const category = protocol.category || 'protocol';

  return [
    `Research ${protocol.name}: confirm the official application, docs and supported assets on ${chain}; record links and contract addresses before connecting a wallet.`,
    `Review ${category} risks, audits, admin controls, bridge dependencies and withdrawal terms; note what remains unverified before using the protocol.`,
    `If it fits your own plan, try a small example position (for example $25–$100; example only, not a recommendation) and record fees and slippage.`,
    `Use one core feature on ${chain} only after checking current fees; an example research session is 10–20 minutes, with no qualifying activity assumed.`,
    `Track deposits, withdrawals and meaningful product use in a dated log; revisit after 7 days as an observation interval, not a promised hold requirement.`,
    `No launch evidence: this snapshot gives no evidence of a token or airdrop; launch likelihood is unknown, and these steps do not imply eligibility or reward.`,
  ];
}

export function buildBoard(snapshot: Snapshot, fit: Fit): Row[] {
  const watchlist = new Set(snapshot.watchlist);
  const candidates = snapshot.protocols.filter(
    protocol => eligible(protocol) && (watchlist.has(protocol.slug) || protocol.tvl_usd >= 5_000_000),
  );

  return candidates
    .map(protocol => ({
      ...protocol,
      implied_value_usd: Math.max(
        1,
        Math.round(Math.exp(fit.intercept + fit.slope * Math.log(protocol.tvl_usd))),
      ),
      watchlist: watchlist.has(protocol.slug),
      launch_likelihood: 'unknown',
      farm_steps: farm(protocol),
    }))
    .sort((a, b) => b.implied_value_usd - a.implied_value_usd || a.slug.localeCompare(b.slug))
    .map((protocol, index) => ({
      ...protocol,
      rank: index + 1,
    }));
}
