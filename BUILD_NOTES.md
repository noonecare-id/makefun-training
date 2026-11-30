# Build notes — readable-source rewrite

## Scope

The existing implementation was expanded on November 30, 2026.
The validated reference was read for design and limitations, not copied as source.
All eight rewritten text files were supplied explicitly through file-edit calls.
The vendor library, MIT license, and existing owner metadata were left intact.
No package installation or network access is needed by this entry.

## Independent recomputation

A throwaway inline Node calculation read the sealed snapshot before editing.
It independently formed log-TVL and log-market-cap pairs, computed their means,
estimated covariance divided by variance, and calculated intercept from the means.
It then measured median absolute residuals and refit once per held-out record.

| Quantity | Recomputed result |
| --- | ---: |
| Traded records | 128 |
| Intercept | 6.964566512435219 |
| Slope | 0.5222655485140031 |
| Median absolute log error | 1.21340811305783 |
| Leave-one-out median absolute log error | 1.2233992594641157 |

These agree with the validated coefficients and errors.
The earlier local notes' error values of 1.2147083 and 1.2242773 were inaccurate;
this rewrite corrects the documentation without changing model computation.
The production fit includes every record with positive market cap and positive TVL.
The independent calculation also checked recorded token metadata; on this
snapshot it selected the same 128 records.

## Preserved model and candidate logic

The production regression retains its original arithmetic summation order.
The implied value is the exponential of intercept plus slope times natural-log
TVL, rounded to whole dollars and floored at one dollar.
Rows sort by descending implied value and then slug, with consecutive ranks.
The board is calibrated on traded-token records, but ranks eligible records
with neither a token symbol nor CoinGecko id.

Category exclusions cover bridges, canonical bridges, liquid staking,
liquid restaking, restaked BTC, and CEXs.
Names are screened for wrapped/staked/staking words, exchange prefixes,
and version suffixes. No new exclusion or discount was added.
Launch likelihood remains unknown for every row.

The original six farm strings are preserved exactly.
They ask readers to verify official sources, review risks, consider an optional
example position, explore a core feature, log activity, and recognize that
the snapshot provides no launch or airdrop evidence.
Example dollars and observation intervals are not requirements or recommendations.

## Reference design and limits

The validated design rejected category multiples because leave-one-out error
was worse than the log-log model despite a stronger in-sample fit.
It also rejected growth, age, and chain-count tilts: their reported correlations
with log market-cap/TVL were −0.149, −0.004, and −0.02 respectively.
Those correlations are design context; they are not new fit inputs.

The reference reported sensitivity fits excluding CEXs (slope about 0.472),
CEXs and bridges (about 0.429), or the five largest market caps (about 0.514).
Those results show cohort dependence; the full-sample fit remains authoritative.
Stablecoin issuers cannot reliably be separated using these ten snapshot fields.
The roughly 3.4-fold typical calibration error does not establish accuracy
on protocols whose token value cannot yet be observed.

## Dashboard preservation

The palette, spacing, table structure, typography, responsive rules,
filters, sorting, detail checklist, model panel, and traded-reference tab
follow the existing dashboard. Farm strings are read directly from generated data.
Peer matching is category first, then logarithmic TVL distance.
Routes remain hash-based: board, detail=<slug>, watchlist, model, and live.
Loading a detail hash does not scroll; clicking a row may scroll to its card.

## Verification method

Build twice with the sealed snapshot and compare board.json, data.js,
and dossier.json byte for byte. Repeat after refreshing screenshots.
Require 198 rows and the exact preserved board digest:

```text
ec21c4b6c59e1e64e1933701fa5c9c6d92c3d122ba75b8febfba7d4a138003aa
```

Check all 40 watchlist slugs, ranks 1–198, descending implied values,
positive whole-dollar values, and six steps per row of 20–600 characters.
Check dashboard bytes and absence of network-address strings.
Render board, detail, and watchlist views with Chrome for Testing;
read back the PNGs and check dimensions and byte sizes.
The requested detail viewport is 1280×1600, which exceeds the 1440-pixel
image-side cap; scale that capture proportionally to 1152×1440 for delivery.
Rebuild outputs so the dossier includes the refreshed images.

Run the kit's worktree check separately. A missing transcript bundle is
expected to fail transcripts_present until the operator makes a bundle.
This task does not bundle, submit, sign, link a wallet, push, or commit.
