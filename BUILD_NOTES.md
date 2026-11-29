# Build notes — token-radar-01

Entry for @andika-pangestu. Built locally only; **not submitted**. Model:
`implied value = exp(6.965 + 0.522 × ln(TVL))`, OLS log-log fit on the snapshot's
own 128 traded tokens. Board: 198 rankable protocols (40 watchlist + 158 early),
ranks 1–198. See README.md for the method, assumptions and limits.

## GPT reviews (gpt-6.1-sol via Codex CLI, second mind — not the builder)

### Review 1 — design review, 2026-11-29 12:04 UTC (43s, 15,164 in / 1,049 out tokens)

Verbatim:

> **A. Log-log base: defensible as a snapshot benchmark, not as a reliable value estimate.** The near-identical in-sample and leave-one-out errors suggest the fit isn’t simply memorizing individual protocols. They don’t establish that the 0.522 slope will hold for the 289 pre-token protocols: validation still uses the same 128-token cohort and its category mix.
>
> **Change:** keep the fit as the main benchmark, but report how its slope and error change when you exclude stablecoins and CEXs, separately. Those are plausible sources of skew; the facts given don’t establish that either should be excluded. Don’t winsorize the growth outlier to fix the regression: growth isn’t in this fit. Also label the result “implied mcap from TVL, calibrated on 128 traded tokens,” not a prediction of launch value or launch probability.
>
> **B. Ranking: keep the implied-value ranking; don’t add a category discount without evidence.** A discount for fund-like categories might make the board feel more farmable, but there’s no launch-likelihood data to calibrate it. Any chosen discount would be an unvalidated editorial judgment that could distort the ranking as much as the giant curators do.
>
> **Change:** show launch likelihood as “unknown” and add a farmability or category filter so readers can find protocols they care about. Keep the board’s rank meaning consistent: estimated value conditional on a token existing.
>
> **C. Growth tilt: drop it.** A weak negative correlation does not support a positive tilt, even at weight 0.10. Calling it deliberately small doesn’t make it evidence-based.
>
> **Change:** rank on the base model alone. If you retain growth as a display field, show the measured relationship and make clear it does not affect rank.
>
> **D. Farm plans and dashboard: the biggest weakness is that the farm steps look more precise than the evidence supports.** Category-specific actions, capital amounts, and hold days can read like optimized recommendations, while the snapshot contains no evidence that farming leads to an airdrop or token launch. The closing risk step helps, but it doesn’t undo that impression.
>
> **One change first:** replace the prescribed capital and hold schedule with a short, protocol-specific “research next” checklist and an explicit no-launch-evidence status. That makes the board useful without implying an expected reward the data can’t establish. Keep the model panel and peer table, but state that the 1.223 leave-one-out error measures fit on the traded-token cohort; it does not measure accuracy on the unlaunched board.

What changed because of it: the growth tilt was dropped entirely (rank is the base
model alone; change_7d and age are display fields only). Farm plans were reframed
as a research-and-use checklist with example sizes labelled as examples, not
recommendations, and an explicit no-launch-evidence status. Launch likelihood is
shown as "unknown" everywhere, with a category filter on the board. The README and
dashboard report the slope/error excluding stablecoins and CEXs separately and
label the output "implied mcap from TVL, calibrated on 128 traded tokens".

### Review 2 — code review, 2026-11-29 12:09 UTC (86s, 47,063 in / 3,139 out tokens)

Reviewed the full `lib/model.ts` + `main.ts` and a description of `app.js`
(not the file itself). Verbatim:

> **No gate violation is demonstrated for the verified snapshot.** The board and determinism results you supplied are fine. The dashboard description does not establish a rendering bug, but it also cannot substitute for reviewing `app.js`.
>
> References below identify functions and exact source lines from the paste.
>
> 1. **Gate compliance**
>
>    - **Board:** The verified 198 rows, watchlist coverage, ranks, descending values and step lengths pass. `buildBoard()` explicitly resolves equal implied values by slug; that is fine.
>    - **Dashboard:** 23,244 bytes and three files are comfortably within the caps. `src="../data.js"`, `src="app.js"` and `href="#board"` are allowed. No prohibited URL is apparent in the description.
>    - **Screenshots:** Their actual count and sizes were not supplied. In `main.ts:73`, `if (shots.length < 3)` checks only the minimum number of copied **regular files**. It does not establish that they are images, that there are at most four, or that each is ≤512 KiB. `SCREENSHOT_CAPS` is passed to `buildDossier()`, but without that implementation I cannot say whether excess files cause rejection, are omitted from the dossier, or are otherwise handled. This is an **unverified gate condition**, not a demonstrated violation.
>    - **Dossier:** Writing it last through the unchanged vendor function is fine on the evidence given.
>
> 2. **Farm-step lengths and duplication**
>
>    **The server’s length handling is fine for every template shown, including arbitrarily long names and chain strings.** In `lib/model.ts`, `stepText()`:
>
>    ```ts
>    if (s.length > 600) s = `${s.slice(0, 596)}...`;
>    ```
>
>    produces **599 UTF-16 code units**, safely below 600. The shortest template outputs already exceed 20 characters. Even for an arbitrary empty `FarmStep`, the formatted string starts at 16 characters, and the padding sentence takes it safely above 20 and far below 600. Padding cannot push an already long string over the cap because it runs only below 20.
>
>    There are exactly six steps, so the count is fine.
>
>    **Duplication is a real maintenance risk, but no actual mismatch is established.** At `radarRow()`, the returned object omits `farm_steps`; the page therefore reconstructs information already generated for `board.json`. Equality requires matching category precedence, capital thresholds, chain fallbacks, punctuation, formatting and truncation. “Intended to be identical” does not prove that.
>
>    One edge worth distinguishing from the length gate: truncating a very long action can remove its cost/time suffix. That contradicts `stepText()`’s “action, then its cost and time” description, although it still passes the stated gate.
>
> 3. **Dashboard JavaScript**
>
>    **No specific rendering, filtering or screenshot bug can be established from the description.** In particular:
>
>    - `history.replaceState()` does **not** fire `hashchange`; the application must update its own state/render explicitly.
>    - The `location.hash` fallback **does** normally fire `hashchange`; whether that causes duplicate renders depends on the handlers.
>    - Losing search focus requires replacing the focused input during rendering. “Renders on every keystroke” alone does not prove that.
>    - A `scrollIntoView()` loop requires some feedback path; none is described.
>
>    Claiming any of these as an existing bug would be guessing. The actual event handlers and rendering code are needed.
>
> 4. **Determinism**
>
>    **No same-environment determinism hole is visible.**
>
>    `buildBoard()` has a deterministic slug tie-breaker. `liveRows()` and `compRows()` leave some comparisons tied, but Node 22’s stable sort preserves the fixed snapshot order. There is no `localeCompare()` in the pasted code. Object construction, `Map` insertion order and JSON serialization are deterministic here. Floating-point calculations do not introduce run-to-run randomness.
>
>    The two byte-identical runs substantiate this.
>
> 5. **Confirmed robustness gaps outside the verified snapshot**
>
>    These are not failures of your current submission:
>
>    - **`lib/model.ts`, `boardIssue()`:** There is no 100–4000 row-count check. The function can return `null` for an undersized or oversized otherwise valid board despite claiming to identify gate refusal.
>    - **`lib/model.ts`, `parseSnapshot()`, TVL validation:** `!Number.isFinite(p.tvl_usd)` allows zero and negative TVL. Zero produces `multiple: Infinity`, later serialized as `null`; negative TVL produces `NaN` and is rejected later by `boardIssue()`. Positive TVL should be required if this parser promises input the logarithmic model can score.
>
> **First fix:** carry the generated `farm_steps` into the dashboard data and render those strings. That removes the identified divergence risk. I see no demonstrated gate blocker requiring a change to the verified board.

What changed because of it: the two robustness gaps were fixed — `boardIssue()`
now checks the 100–4000 row count, and `parseSnapshot()` requires `tvl_usd > 0`.
The "carry farm_steps into data.js" suggestion was NOT adopted: it would grow
`data.js` by ~270 KB and risk the dossier text cap. Instead the duplication risk
was checked empirically — a script extracted the client-side `farmSteps` /
`actionFor` / `capitalFor` from `app.js` and compared against the server's for
all 198 rows: **0 mismatches, max step length 243**. The screenshot gap GPT
flagged as unverified was closed afterwards: the 3 screenshots are real renders
of this dashboard (board 194,603 B; detail 275,680 B; filtered 193,776 B — all
≤ 512 KiB), each viewed and confirmed.

## Fixes found by screenshot verification (2026-11-29 ~12:20 UTC)

- `app.js` called `scrollIntoView()` on every render with a detail hash, which
  left the top ~40–55% of the detail screenshot blank in headless Chrome.
  Scrolling now happens only when a row is clicked; a `#detail=…` load renders
  from the top of the page. Re-verified visually.
- The peers panel label said peers were "in the same category"; peers are
  nearest by category first, then by closest TVL, and can come from other
  categories. Label corrected to match.

## Kit pre-submit check (2026-11-29 12:21 UTC)

`node cli/makefun.mjs check --kit . --repo ../../entry --worktree` from the kit
dir: **4 passed** (competition_open, snapshot, license_osi, entrypoint),
**1 failed** (transcripts_present — no bundle yet, expected), 15 skipped,
5 checked at submission (repo_public, repo_owner, repo_created_after_open,
commit_in_repo, duplicate_snapshot — all need the public repo + submit step).

## Submission caveats (read before submitting)

1. **Transcripts decide whether this entry can be paid.** This build was made
   in Muse, whose sessions `makefun bundle` cannot read. The kit check says a
   handed-over session "is ranked where it scores but takes no paid place"
   (`handed_over_places` is none for this bounty). To compete for the $1,325,
   the build should be re-run in a client whose sessions are recorded
   (the kit names Superbot, https://superbot.gg, as a free option), or the
   transcripts must be handed over with the understanding that the entry can
   rank but cannot take a paid place.
2. **Repo owner.** Andika signed in via Google with no GitHub login linked, so
   the repo needs `.makefun/owner.json` containing
   `{"wallet": "<his linked wallet address>"}` at submission (or submit from an
   account signed in with GitHub as the repo owner). His wallet is linked on
   his profile as of 2026-11-29 ~19:17 WIB; the address must be read from the
   profile at submit time, not invented.
3. **Repo not created yet.** No public GitHub repo exists, nothing is pushed,
   nothing is signed. Create the repo after choosing a name, `git init`, commit
   the entry (out/ is gitignored test output), push, then submit before
   2026-12-14 10:00 UTC.
