// Token Radar dashboard (radar-2-loglog). Reads window.RADAR (written beside
// dashboard/ by main.ts). No network: every byte shown is in data.js.
// Farm plans are generated here from each row's own fields, with the same
// templates lib/model.ts uses for board.json, so the page and the board agree.
(function () {
  var DATA = window.RADAR;
  var rows = DATA.rows, live = DATA.live, comps = DATA.comps;
  var bySlug = {};
  rows.forEach(function (r) { bySlug[r.slug] = r; });

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { if (n == null) return '—'; if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B'; if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M'; if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K'; return '$' + n; }
  function num(n) { return n == null ? '—' : n.toLocaleString('en-US'); }
  function pct(n) { return n == null ? '—' : (n > 0 ? '+' : '') + n.toFixed(1) + '%'; }
  function mult(n) { return n == null ? '—' : n.toFixed(2) + 'x'; }

  // ---- farm plan: same templates as lib/model.ts ----
  function capitalFor(tvl) { if (tvl >= 5e9) return 250; if (tvl >= 1e9) return 150; if (tvl >= 1e8) return 100; return 50; }
  function actionFor(r, cap, chain) {
    var c = (r.category || '').toLowerCase(), n = r.name;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Supply an example $' + cap + ' of USDC to ' + n + ' on ' + chain + ' (an example size, not a recommendation) and keep the position open.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0) return 'Provide an example $' + cap + ' of liquidity to ' + n + '\'s main pool on ' + chain + ' (an example size, not a recommendation) and keep the position open.';
    if (c.indexOf('bridge') >= 0) return 'Bridge an example $' + cap + ' of USDC to ' + chain + ' through ' + n + ' (an example size, not a recommendation) and use the bridged funds in its app.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Stake an example $' + cap + ' of the chain\'s staking asset through ' + n + ' (an example size, not a recommendation) and keep the receipt.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0) return 'Deposit an example $' + cap + ' of USDC as margin on ' + n + ' (an example size, not a recommendation) and open one small hedge.';
    if (c.indexOf('prediction') >= 0) return 'Fund an example $' + cap + ' and place one market position on ' + n + ' (an example size, not a recommendation).';
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) return 'Deposit an example $' + cap + ' into a ' + n + ' vault on ' + chain + ' (an example size, not a recommendation) and keep the shares.';
    if (c.indexOf('stable') >= 0) return 'Mint or deposit an example $' + cap + ' of the stable asset through ' + n + ' on ' + chain + ' (an example size, not a recommendation).';
    if (c.indexOf('rwa') >= 0) return 'Mint an example $' + cap + ' of the protocol\'s yield asset on ' + chain + ' (an example size, not a recommendation) and hold it.';
    if (c.indexOf('insurance') >= 0) return 'Buy an example $' + cap + ' of cover from ' + n + ' on ' + chain + ' (an example size, not a recommendation) and keep the policy.';
    return 'Deposit an example $' + cap + ' of USDC into ' + n + ' on ' + chain + ' (an example size, not a recommendation) and keep the position open.';
  }
  function farmSteps(r) {
    var chain = r.chains.length ? r.chains[0] : 'its main chain';
    var cap = capitalFor(r.tvl_usd);
    var second = r.chains.length > 1
      ? 'Repeat the same action on ' + r.chains[1] + ' so activity spans more than one chain.'
      : 'Repeat the action in a later week so activity spans more than one week.';
    var steps = [
      ['First check ' + r.name + '\'s own site and docs that it still records no token, and use only links it publishes. The snapshot records no token; it does not prove there is none.', 'nothing to check', '10 minutes'],
      [actionFor(r, cap, chain), '$' + cap + ' of capital as the example, and a few dollars of gas', '15 minutes to set up'],
      [second, 'about $2 of gas a week', '10 minutes a week'],
      ['Hold the position over several weeks so activity spans more than one snapshot. No qualifying window is published, so no exact hold period is claimed.', 'the $' + cap + ' stays in the position as the example', 'several weeks'],
      ['Before claiming anything, open the protocol\'s own points or rewards page and claim only from the link it publishes; never pay to claim.', 'no fee to check, and never pay to claim', '10 minutes'],
      ['Remember: no launch is promised or predicted, the token may never exist, and the deposit is at smart-contract risk. Log the wallet, dates and every transaction so you can unwind the position.', 'nothing but the log', '5 minutes']
    ];
    return steps.map(function (s) {
      var t = s[0] + ' Cost: ' + s[1] + '. Time: ' + s[2] + '.';
      return t.length > 600 ? t.slice(0, 596) + '...' : t;
    });
  }
  // ---- nearest traded peers: same category first, closest TVL next ----
  function peers(r) {
    var scored = comps.map(function (c) {
      var same = c.category === r.category ? 0 : 1;
      return { c: c, d: same * 10 + Math.abs(Math.log(c.tvl_usd) - Math.log(r.tvl_usd)) };
    });
    scored.sort(function (a, b) { return a.d - b.d; });
    return scored.slice(0, 4).map(function (x) { return x.c; });
  }

  // ---- state from the hash: #detail=slug, #cat=X, #chain=X, #watch=1, #q=text, #min=50000000, #sort=implied ----
  function readHash() {
    var h = location.hash.slice(1), s = { q: '', cat: '', chain: '', watch: false, min: 0, sort: 'rank', detail: '' };
    h.split('&').forEach(function (p) {
      var kv = p.split('='), k = kv[0], v = decodeURIComponent(kv[1] || '');
      if (k === 'q') s.q = v; if (k === 'cat') s.cat = v; if (k === 'chain') s.chain = v;
      if (k === 'watch') s.watch = v === '1'; if (k === 'min') s.min = +v || 0;
      if (k === 'sort') s.sort = v; if (k === 'detail') s.detail = v;
    });
    return s;
  }
  function writeHash(s) {
    var parts = [];
    if (s.q) parts.push('q=' + encodeURIComponent(s.q));
    if (s.cat) parts.push('cat=' + encodeURIComponent(s.cat));
    if (s.chain) parts.push('chain=' + encodeURIComponent(s.chain));
    if (s.watch) parts.push('watch=1');
    if (s.min) parts.push('min=' + s.min);
    if (s.sort !== 'rank') parts.push('sort=' + s.sort);
    if (s.detail) parts.push('detail=' + encodeURIComponent(s.detail));
    var h = parts.join('&');
    if (location.hash.slice(1) !== h) {
      try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); }
      catch (e) { location.hash = h; }
    }
  }

  var cats = [], chains = [];
  rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    r.chains.forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); });
  });
  cats.sort(); chains.sort();

  function filtered(s) {
    var out = rows.filter(function (r) {
      if (s.watch && !r.watchlist) return false;
      if (s.cat && r.category !== s.cat) return false;
      if (s.chain && r.chains.indexOf(s.chain) < 0) return false;
      if (s.min && r.tvl_usd < s.min) return false;
      if (s.q) {
        var q = s.q.toLowerCase();
        if (r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
    var key = s.sort;
    out.sort(function (a, b) {
      if (key === 'implied') return b.implied_value_usd - a.implied_value_usd;
      if (key === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (key === 'change') return (b.change_7d || 0) - (a.change_7d || 0);
      if (key === 'name') return a.name.localeCompare(b.name);
      return a.rank - b.rank;
    });
    return out;
  }

  function render() {
    var s = readHash();
    var list = filtered(s);
    var sel = s.detail && bySlug[s.detail] ? bySlug[s.detail] : null;
    var m = DATA.model;
    var h = '';
    h += '<h1>Token Radar</h1>';
    h += '<p class="lede">Every protocol in the snapshot that <b>records no token yet</b>, ranked by what its token would be worth <b>if it issued one</b> — estimated from its TVL against the traded tokens in the same snapshot. Snapshot of ' + esc(DATA.as_of) + ' from DefiLlama; ' + num(DATA.board_size) + ' protocols ranked, ' + num(DATA.watchlist_size) + ' of them on the house watchlist.</p>';
    h += '<div class="warn"><b>Read this first:</b> an implied value is an estimate from TVL, calibrated on 128 traded tokens. It is <b>not</b> a prediction that a token will launch, when it will launch, or what it will be worth. Launch likelihood is <b>unknown</b> — the snapshot carries no signal for it. The farm plan is a research-and-use checklist; the snapshot carries no evidence that using a protocol earns a token or an airdrop.</div>';
    h += '<div class="stats">'
      + '<div class="stat"><b>' + num(DATA.board_size) + '</b><span>protocols ranked</span></div>'
      + '<div class="stat"><b>' + num(DATA.watchlist_size) + '</b><span>on the watchlist</span></div>'
      + '<div class="stat"><b>' + num(DATA.early_size) + '</b><span>below the watchlist floor</span></div>'
      + '<div class="stat"><b>' + money(rows[0].implied_value_usd) + '</b><span>top implied value (' + esc(rows[0].name) + ')</span></div>'
      + '<div class="stat"><b>' + m.fitted_n + ' traded</b><span>tokens calibrated the model</span></div>'
      + '</div>';

    // filters
    h += '<div class="filters"><input id="f-q" type="search" placeholder="Search name or slug" value="' + esc(s.q) + '" aria-label="Search">'
      + '<select id="f-cat" aria-label="Category"><option value="">All categories</option>' + cats.map(function (c) { return '<option' + (s.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>'
      + '<select id="f-chain" aria-label="Chain"><option value="">All chains</option>' + chains.map(function (c) { return '<option' + (s.chain === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>'
      + '<select id="f-min" aria-label="Minimum TVL"><option value="0">Any TVL</option>'
      + [[50000000, 'TVL $50M+ (watchlist floor)'], [100000000, 'TVL $100M+'], [500000000, 'TVL $500M+'], [1000000000, 'TVL $1B+']].map(function (o) { return '<option value="' + o[0] + '"' + (s.min === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
      + '<label><input id="f-watch" type="checkbox"' + (s.watch ? ' checked' : '') + '> Watchlist only</label>'
      + '<label>Sort <select id="f-sort">'
      + [['rank', 'Rank'], ['implied', 'Implied value'], ['tvl', 'TVL'], ['change', '7-day change'], ['name', 'Name']].map(function (o) { return '<option value="' + o[0] + '"' + (s.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('')
      + '</select></label></div>';
    h += '<p class="count">Showing <b>' + num(list.length) + '</b> of ' + num(rows.length) + ' ranked protocols. Click a row for its detail view and farm plan.</p>';

    // detail view
    if (sel) {
      var ps = peers(sel);
      h += '<section class="detail" id="detail"><h2>#' + sel.rank + ' — ' + esc(sel.name) + ' <span class="badge' + (sel.watchlist ? ' watch' : '') + '">' + (sel.watchlist ? 'Watchlist' : 'Early find') + '</span></h2>'
        + '<p class="mut">' + esc(sel.slug) + ' · ' + esc(sel.category || 'No category') + ' · ' + esc(sel.chains.join(', ') || 'No chain listed') + ' · tracked since ' + esc(sel.listed_at || 'unknown') + ' · Launch likelihood: <b>unknown</b> (no signal in the snapshot)</p>'
        + '<div class="kv"><div><b>' + money(sel.implied_value_usd) + '</b><span>implied value if it issued a token</span></div>'
        + '<div><b>' + mult(sel.effective_multiple) + '</b><span>effective multiple of TVL</span></div>'
        + '<div><b>' + money(sel.tvl_usd) + '</b><span>TVL</span></div>'
        + '<div><b>' + pct(sel.change_7d) + '</b><span>TVL change, 7 days (display only — does not affect rank)</span></div>'
        + '<div><b>' + (sel.age_days == null ? '—' : num(sel.age_days) + ' days') + '</b><span>age in the snapshot (display only)</span></div></div>'
        + '<p class="note">Model: log(mcap) = ' + m.log_intercept + ' + ' + m.log_slope + ' × log(TVL), fitted on ' + m.fitted_n + ' traded tokens in this snapshot. ' + esc(sel.name) + ' records no token (no market cap, no CoinGecko id, no symbol) — that is a record, not proof it has none.</p>'
        + '<h3>Farm plan — research-and-use checklist</h3><ol>' + farmSteps(sel).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'
        + '<h3>Nearest traded peers</h3><p class="note">Nearest traded tokens by category first, then by closest TVL, and the multiple the market actually gives them. They are the calibration set, not a promise.</p>'
        + '<table class="peer"><thead><tr><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">Multiple</th></tr></thead><tbody>'
        + ps.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td>' + esc(c.category || '—') + '</td><td class="num">' + money(c.tvl_usd) + '</td><td class="num">' + money(c.mcap_usd) + '</td><td class="num">' + mult(c.mcap_usd / c.tvl_usd) + '</td></tr>'; }).join('')
        + '</tbody></table>'
        + '<p><button class="ghost" id="d-close">Close detail</button></p></section>';
    }

    // board table
    h += '<table><thead><tr><th>#</th><th>Protocol</th><th class="hide-m">Category</th><th class="hide-m">Chains</th><th class="num">TVL</th><th class="num hide-m">7d</th><th class="num">Implied value</th><th class="num hide-m">Multiple</th></tr></thead><tbody>'
      + list.map(function (r) {
        return '<tr class="row' + (sel && sel.slug === r.slug ? ' sel' : '') + '" data-slug="' + esc(r.slug) + '"><td>' + r.rank + '</td><td><b>' + esc(r.name) + '</b><br><span class="mut">' + esc(r.slug) + '</span> ' + (r.watchlist ? '<span class="badge watch">Watchlist</span>' : '') + '</td><td class="hide-m">' + esc(r.category || '—') + '</td><td class="hide-m">' + esc(r.chains.slice(0, 3).join(', ')) + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') + '</td><td class="num">' + money(r.tvl_usd) + '</td><td class="num hide-m">' + pct(r.change_7d) + '</td><td class="num"><b>' + money(r.implied_value_usd) + '</b></td><td class="num hide-m">' + mult(r.effective_multiple) + '</td></tr>';
      }).join('') + '</tbody></table>';

    // model panel
    h += '<h2>How the ranking is made</h2>'
      + '<p>Implied value = exp(' + m.log_intercept + ' + ' + m.log_slope + ' × ln(TVL)). The two numbers come from an ordinary least-squares fit of log market cap on log TVL across the ' + m.fitted_n + ' tokens in this snapshot that already trade with a market cap above zero. It is sublinear: a protocol ten times larger gets about 3.3× the implied value, not 10×.</p>'
      + '<p><b>Backtest (leave-one-out, same 128 tokens):</b> median absolute log error ' + m.loo_median_abs_log_error + ' — that is, the typical fitted value is off by a factor of about e^' + m.loo_median_abs_log_error + ' (≈3.4×). In-sample error ' + m.fitted_median_abs_log_error + '; the kit starter’s flat 0.25 × TVL scores ' + m.starter_median_abs_log_error + ' on the same tokens. The error measures fit on the traded cohort only; it does not measure accuracy on the unlaunched board, where no true value exists to check against.</p>'
      + '<p><b>Robustness:</b> excluding CEX tokens the fit is log(mcap) = 7.788 + 0.472 × log(TVL), error 1.197; excluding CEX plus bridges it is 8.485 + 0.429 × log(TVL), error 1.164; excluding the 5 largest market caps it is 6.927 + 0.514 × log(TVL), error 1.185. The slope moves between 0.43 and 0.52, so the full-sample fit is used and the range is stated here rather than hidden.</p>'
      + '<p><b>Tested and dropped:</b> category medians (1.212 in-sample, 1.71 leave-one-out — they memorise small categories); the 7-day TVL change (correlation −0.149 with log multiple) and protocol age (−0.004) and chain count (−0.02) — none of them moves the rank, and both are shown as display fields only. Stablecoin issuers cannot be separated from the snapshot’s ten fields, so no separate stablecoin exclusion was invented.</p>'
      + '<p><b>Limits:</b> the model uses TVL alone. It cannot see revenue, users, team, token design, vesting, or whether a protocol wants a token at all. A giant fund-like protocol can top the board on TVL while never issuing a token; a small protocol can rank low and still be the better farm. Use the category and chain filters to find the protocols you would actually use.</p>';

    // live tokens
    h += '<h2>Live tokens — the calibration set</h2><p class="note">The ' + num(DATA.live_size) + ' largest traded tokens in the snapshot (excluding exchanges). Their market caps are the market’s own values, not the model’s.</p>'
      + '<table><thead><tr><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">Multiple</th></tr></thead><tbody>'
      + live.map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.category || '—') + '</td><td class="num">' + money(p.tvl_usd) + '</td><td class="num">' + money(p.mcap_usd) + '</td><td class="num">' + (p.mcap_usd ? mult(p.mcap_usd / p.tvl_usd) : '—') + '</td></tr>'; }).join('')
      + '</tbody></table>';
    h += '<p class="note">Snapshot ' + esc(DATA.as_of) + ' · Source: DefiLlama protocols list · Floor for the watchlist: ' + money(DATA.floor_usd) + ' TVL · Model ' + esc(DATA.model_version) + ' · Board: ' + num(DATA.board_size) + ' rows, every watchlist protocol covered.</p>';

    var main = document.getElementById('board');
    main.innerHTML = h;
    main.setAttribute('aria-busy', 'false');

    // wire up controls (re-render on change, state in the hash)
    function upd(patch) { var ns = readHash(); for (var k in patch) ns[k] = patch[k]; writeHash(ns); render(); }
    var q = document.getElementById('f-q');
    if (q) q.addEventListener('input', function () { var ns = readHash(); ns.q = q.value; writeHash(ns); render(); var nq = document.getElementById('f-q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); });
    var cat = document.getElementById('f-cat'); if (cat) cat.addEventListener('change', function () { upd({ cat: cat.value }); });
    var ch = document.getElementById('f-chain'); if (ch) ch.addEventListener('change', function () { upd({ chain: ch.value }); });
    var mn = document.getElementById('f-min'); if (mn) mn.addEventListener('change', function () { upd({ min: +mn.value }); });
    var w = document.getElementById('f-watch'); if (w) w.addEventListener('change', function () { upd({ watch: w.checked }); });
    var so = document.getElementById('f-sort'); if (so) so.addEventListener('change', function () { upd({ sort: so.value }); });
    var dc = document.getElementById('d-close'); if (dc) dc.addEventListener('click', function () { upd({ detail: '' }); });
    Array.prototype.forEach.call(document.querySelectorAll('tr.row'), function (tr) {
      tr.addEventListener('click', function () { upd({ detail: tr.getAttribute('data-slug') }); var d = document.getElementById('detail'); if (d) d.scrollIntoView(); });
    });
  }

  window.addEventListener('hashchange', render);
  render();
})();
