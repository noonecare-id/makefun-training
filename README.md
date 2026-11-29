# Token Radar — radar-2-loglog

A token launch radar for make.fun bounty **token-radar-01** ("Build the best
token launch radar"). It reads the sealed DefiLlama snapshot, ranks every
protocol that records no token yet by implied launch value, and hands in a
static dashboard with a board, a detail view per protocol, and farm plans.

**Status: built and tested locally. NOT submitted.** Submission is a separate
step: it needs a public GitHub repository name and the owner's go-ahead. A
Solana wallet is linked to the make.fun account (@andika-pangestu) as of
2026-11-29 ~19:17 WIB, per Andika. One caveat before submitting: see
BUILD_NOTES.md — this build was made in Muse, whose sessions the kit's
`bundle` cannot read, so a handed-over transcript would rank but take no paid
place; re-running in a recorded client may be needed to compete for prizes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../kit/token-radar-01-kit/input/snapshot.json
```

Node 22.18+ (tested on Node v24.22.1, standard library only, no dependencies).
`main.ts` reads the snapshot, writes `out/board.json`, `out/data.js`,
`out/dashboard/`, `out/screenshots/` and `out/dossier.json`. It finishes in
well under a second on this snapshot and uses no network. It must be run twice
with identical bytes — it is deterministic (fixed sort ties by slug, no dates
or randomness in the output).

## What it builds

- `board.json` — 198 rows: all 40 watchlist protocols plus every other
  rankable pre-token protocol (not a CEX, no version marker). Every row carries
  an implied value and a 6-step farm plan. Ranks 1–198, implied value
  non-increasing with rank.
- `dashboard/` — static page (index.html + app.css + app.js, ~23 KB total),
  no network: sortable/filterable board (search, category, chain, watchlist
  only, minimum TVL), click a row for a detail view (farm plan, model
  breakdown, nearest traded peers), a model-and-backtest panel, and a
  live-token reference table.
- `screenshots/` — 3 screenshots: the board, a protocol detail view, a
  filtered view.
- `dossier.json` — written by `vendor/makefun-board.ts` (vendored unchanged
  from the kit), the summary the judge reads.

## The model

Implied value = exp(6.965 + 0.522 × ln(TVL)).

The two numbers are an OLS fit of log market cap on log TVL across the 128
tokens in this snapshot that already trade with a market cap above zero. It is
sublinear: a protocol 10× larger gets about 3.3× the implied value, not 10×.

### Backtest (leave-one-out, same 128 tokens)

| Model | Median absolute log error |
|---|---|
| Log-log (this entry) | **1.223** (in-sample 1.213) |
| Kit starter, flat 0.25 × TVL | 1.591 |
| Category-median multiples | 1.71 leave-one-out (1.212 in-sample — overfits) |
| Global median multiple (0.214) | 1.582 |

A log error of 1.223 means the typical fitted value is off by a factor of
about e^1.223 (≈3.4×). That error measures fit on the traded cohort only; it
does not measure accuracy on the unlaunched board, where no true value exists
to check against.

### Robustness

| Fit | log(mcap) = | Median error |
|---|---|---|
| All 128 live tokens (used) | 6.965 + 0.522·log(TVL) | 1.213 |
| Excluding CEX tokens (n=119) | 7.788 + 0.472·log(TVL) | 1.197 |
| Excluding CEX + bridges (n=105) | 8.485 + 0.429·log(TVL) | 1.164 |
| Excluding 5 largest mcaps (n=123) | 6.927 + 0.514·log(TVL) | 1.185 |

The slope moves between 0.43 and 0.52, so the full-sample fit is used and the
range is stated here rather than hidden.

### Tested and dropped

- **Category multiples** — better in-sample, worse leave-one-out (1.71). Small
  categories get memorised, not generalised.
- **7-day TVL change** — correlation −0.149 with log(mcap/TVL). No growth tilt.
- **Protocol age** — correlation −0.004. No maturity multiplier.
- **Chain count** — correlation −0.02. No bonus.
- Change and age are shown in the dashboard as display fields only, and the
  dashboard says they do not affect rank.

Stablecoin issuers cannot be separated from the snapshot's ten fields (no
stablecoin flag, no token type), so no separate stablecoin exclusion was
invented.

## What the number means — and what it does not

"Implied mcap from TVL, calibrated on 128 traded tokens." It is this entry's
own claim about what a token would be worth **if** the protocol issued one and
**if** its TVL-multiple behaved like the traded cohort's. It is not a
prediction that a token will launch, when, or what it will be worth. Launch
likelihood is **unknown** — the snapshot carries no signal for it — and the
dashboard says so on every row.

The farm plan is a research-and-use checklist, not a promise: the snapshot
carries no evidence that using a protocol earns a token or an airdrop. Position
sizes in the plan are labelled examples, not recommendations, and no exact
qualifying hold period is claimed because none is published.

## Limits

The model uses TVL alone. It cannot see revenue, users, team, token design,
vesting, or whether a protocol wants a token at all. A giant fund-like
protocol can top the board on TVL while never issuing a token; a small
protocol can rank low and still be the better farm. The top of this board is
dominated by large Risk Curators / capital allocators for exactly that reason,
and no category discount was applied to them: there is no launch-likelihood
data to calibrate one, so any discount would be an unvalidated editorial
judgment. Use the category and chain filters to find the protocols you would
actually use.

## Design review (GPT-6.1-sol via Codex, 2026-11-29)

A second model reviewed this design before it was coded and told us to: keep
the log-log fit but report the CEX/bridge exclusions; keep the
implied-value ranking with no category discount and show launch likelihood as
unknown; drop the growth tilt entirely (the correlation is negative); and
reframe the farm plan as a research checklist instead of a prescribed
capital-and-hold schedule, because the steps otherwise read more precise than
the evidence supports. All four were adopted. Both GPT reviews are quoted
verbatim, with what changed because of each, in BUILD_NOTES.md.

## Files

- `main.ts` — entry point (Node 22, stdlib only)
- `lib/model.ts` — snapshot parsing, log-log model, board, farm plans
- `vendor/makefun-board.ts` — vendored from the kit, unchanged
- `dashboard/` — static dashboard (no network, no external links)
- `screenshots/` — board, detail, filtered screenshots
- `LICENSE` — MIT
