# Token Radar — Field Notes

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/noonecare-id/makefun-training/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/noonecare-id/makefun-training/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

An offline research dashboard for the sealed token-radar-01 snapshot.
It ranks 198 eligible protocols by an implied market-cap benchmark,
including all 40 house watchlist protocols and 158 additional candidates.
The snapshot records no token for these candidates; that record can be incomplete.
Launch likelihood is **unknown** throughout.

## Run locally

Use Node 22.18 or newer. There are no dependencies to install.

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../kit/token-radar-01-kit/input/snapshot.json
```

`--input` accepts a file or a directory containing `snapshot.json`.
The default is `/input/snapshot.json`.
`MAKEFUN_OUTPUT_DIR` defaults to `/output`.
Open `out/dashboard/index.html` directly in a browser after building.
The program and dashboard need no network.

The build writes `board.json`, `data.js`, copies `dashboard/` and
`screenshots/`, then writes `dossier.json` through the unchanged vendor library.
The data script includes the candidates, their exact farm steps, the fitted
coefficients, and a reference table of positive-market-cap records.

## Model and method

The model fits ordinary least squares to natural-log market cap against
natural-log TVL on the snapshot's 128 positive-market-cap records.
TVL must be finite and greater than zero when parsing the snapshot.

```text
implied value = max(1, round(exp(intercept + slope × ln(TVL))))
intercept = 6.964566512435219
slope = 0.5222655485140031
```

Median absolute log error is 1.213408 in sample and 1.223399 with
leave-one-out refitting. These errors describe the traded cohort only.
They do not validate the values of candidates without a recorded token.
An absolute log error of about 1.223 corresponds to a factor of about 3.4.

Ranking uses this base model alone, descending by whole-dollar implied value,
with slug as the tie-breaker. Seven-day change and tracking age are display
context. There is no growth tilt, age multiplier, chain bonus, or category discount.

## Candidate exclusions

Candidates must have neither a recorded CoinGecko id nor a token symbol.
Excluded categories are Bridge, Canonical Bridge, Liquid Staking,
Liquid Restaking, Restaked BTC, and CEX, matched without regard to case.
Names containing a whole word wrapped, staked, or staking are excluded.
Exchange-name prefixes and trailing version markers are also excluded.
Eligible watchlist records and other eligible records with TVL of at least
$5 million are included. Parent relationships are absent from the ten-field
snapshot; the house watchlist already incorporates its own parent check.

## Dashboard

The board supports search, category, chain, watchlist-only, and minimum-TVL
filters, plus sorting by rank, protocol name, TVL, or implied market cap.
Click a row to see its six-step checklist, model breakdown, and three nearest
traded peers, ordered by category match first and then logarithmic TVL distance.
The model/backtest and traded-reference panels are separate tabs.

Direct view addresses remain `#board`, `#detail=sentora-curator`,
`#watchlist`, `#model`, and `#live`.
The three dashboard source files stay below the 64 KiB source budget.

## Meaning and limits

Values are this entry's conditional market-cap benchmark, not make.fun's
claim and not a prediction that a token will launch or earn a particular price.
The snapshot cannot establish revenue, users, token design, vesting,
team intentions, launch timing, or airdrop rules.
Large capital allocators can lead this TVL-based board without ever issuing a token.

Farm plans are research-and-use checklists with explicitly labelled example
amounts and intervals. They establish no eligibility, qualifying hold period,
or expected reward. Every plan states that the snapshot has no launch evidence.

The validated design's sensitivity analysis found slopes around 0.43–0.52
under cohort exclusions. That uncertainty is retained as a limit, rather than
changing the base fit. No stablecoin flag is available to justify a separate
stablecoin exclusion.

## Readable-source rewrite

This revision expands the formerly minified source into named functions,
separate declarations, indented markup, and individual CSS declarations.
The model, candidate selection, ranking, farm wording, and hash routes are retained.
See BUILD_NOTES.md for the recomputation and verification method.
The MIT license and vendored dossier implementation remain unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
