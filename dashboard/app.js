(() => {
  const data = window.RADAR_DATA;
  const rows = data.rows;
  const el = id => document.getElementById(id);
  let sort = 'rank';
  let direction = 1;

  function money(value) {
    if (value >= 1e9) {
      return '$' + (value / 1e9).toFixed(2) + 'B';
    }

    if (value >= 1e6) {
      return '$' + (value / 1e6).toFixed(1) + 'M';
    }

    return '$' + Math.round(value).toLocaleString();
  }

  function change(value) {
    if (value == null) {
      return '—';
    }

    return (value > 0 ? '+' : '') + value.toFixed(1) + '%';
  }

  el('asof').textContent = 'SNAPSHOT · ' + data.as_of;

  const options = [
    ['category', [...new Set(rows.map(row => row.category).filter(Boolean))].sort()],
    ['chain', [...new Set(rows.flatMap(row => row.chains))].sort()],
  ];

  for (const [id, values] of options) {
    for (const value of values) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      el(id).append(option);
    }
  }

  function visible() {
    const query = el('search').value.toLowerCase();
    const category = el('category').value;
    const chain = el('chain').value;
    const minimum = +el('minTvl').value;

    return rows
      .filter(row => (
        (!query || (row.name + ' ' + row.slug).toLowerCase().includes(query)) &&
        (!category || row.category === category) &&
        (!chain || row.chains.includes(chain)) &&
        (!el('watch').checked || row.watchlist) &&
        row.tvl_usd >= minimum
      ))
      .sort((a, b) => {
        const x = a[sort];
        const y = b[sort];

        return direction * (typeof x === 'string' ? x.localeCompare(y) : x - y);
      });
  }

  function render() {
    const matches = visible();
    el('count').textContent = `${matches.length} / ${rows.length} protocols`;
    el('rows').innerHTML = matches.map(row => `
      <tr data-slug="${row.slug}">
        <td class="rank">${row.rank}</td>
        <td>
          <span class="name">${row.name}</span>
          ${row.watchlist ? '<span class="watchmark">●</span>' : ''}
          <span class="slug">${row.slug}</span>
        </td>
        <td><span class="badge">${row.category || 'Unclassified'}</span></td>
        <td>${row.chains.slice(0, 2).join(', ') || '—'}</td>
        <td>${money(row.tvl_usd)}</td>
        <td class="value">${money(row.implied_value_usd)}</td>
        <td>${change(row.change_7d)}</td>
        <td class="unknown">unknown</td>
      </tr>
    `).join('');

    document.querySelectorAll('#rows tr').forEach(row => {
      row.onclick = () => showDetail(row.dataset.slug, true);
    });
  }

  function showDetail(slug, scroll = false) {
    const row = rows.find(candidate => candidate.slug === slug);

    if (!row) {
      return;
    }

    const peers = data.live.slice().sort((a, b) => (
      Number(b.category === row.category) - Number(a.category === row.category) ||
      Math.abs(Math.log(a.tvl_usd / row.tvl_usd)) - Math.abs(Math.log(b.tvl_usd / row.tvl_usd))
    )).slice(0, 3);
    const age = row.listed_at
      ? Math.max(0, Math.floor((Date.parse(data.as_of) - Date.parse(row.listed_at)) / 86400000)) + ' days at snapshot'
      : 'not reported';
    const box = el('detail');

    box.innerHTML = `
      <article class="detailcard">
        <div class="detailhead">
          <div>
            <div class="eyebrow">RANK ${row.rank} · ${row.category || 'UNCATEGORIZED'}</div>
            <h3>${row.name}</h3>
            <div class="mini">${row.slug} · ${row.chains.join(', ') || 'chain unreported'}</div>
          </div>
          <a class="close" href="#board">Close ×</a>
        </div>
        <div class="stats">
          <div class="stat"><small>TVL</small><b>${money(row.tvl_usd)}</b></div>
          <div class="stat"><small>IMPLIED MCAP</small><b>${money(row.implied_value_usd)}</b></div>
          <div class="stat"><small>LAUNCH LIKELIHOOD</small><b>unknown</b></div>
        </div>
        <div class="detailgrid">
          <section>
            <h4>RESEARCH & USE CHECKLIST · NO LAUNCH EVIDENCE</h4>
            <ol>${row.farm_steps.map(step => `<li>${step}</li>`).join('')}</ol>
          </section>
          <section>
            <h4>MODEL BREAKDOWN</h4>
            <p class="mini">exp(${data.model.intercept.toFixed(3)} + ${data.model.slope.toFixed(3)} × ln(${money(row.tvl_usd)})) = ${money(row.implied_value_usd)}</p>
            <p class="mini">Base TVL model only. Seven-day change ${change(row.change_7d)} and tracking age (${age}) are display context; neither changes rank.</p>
            <h4>NEAREST TRADED PEERS · CATEGORY FIRST, THEN TVL</h4>
            ${peers.map(peer => `<span class="pill">${peer.name} · ${money(peer.tvl_usd)} TVL</span>`).join('') || '<p class="mini">No traded peers in this category.</p>'}
          </section>
        </div>
      </article>
    `;

    // A direct detail hash starts at the top; only a row click scrolls.
    if (scroll) {
      box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    const hash = 'detail=' + encodeURIComponent(slug);

    if (location.hash.slice(1) !== hash) {
      location.hash = hash;
    }
  }

  function tab(name) {
    for (const view of ['board', 'model', 'live']) {
      el(view + 'View').classList.toggle('hidden', view !== name);
      el(view + 'Tab').classList.toggle('active', view === name);
    }

    if (name === 'model') {
      model();
    }

    if (name === 'live') {
      live();
    }
  }

  function model() {
    el('modelView').innerHTML = `
      <h2>Model & backtest</h2>
      <p>Implied market capitalization from TVL, calibrated on ${data.model.count} traded tokens in this frozen snapshot. It estimates value conditional on a token existing; it does not estimate whether or when one launches.</p>
      <div class="stats">
        <div class="stat"><small>INTERCEPT</small><b>${data.model.intercept.toFixed(3)}</b></div>
        <div class="stat"><small>SLOPE</small><b>${data.model.slope.toFixed(3)}</b></div>
        <div class="stat"><small>IN-SAMPLE MEDIAN ABS LOG ERROR</small><b>${data.model.median_abs_log_error.toFixed(3)}</b></div>
        <div class="stat"><small>LEAVE-ONE-OUT ERROR</small><b>${data.model.loo_median_abs_log_error.toFixed(3)}</b></div>
      </div>
      <h3>What enters the rank</h3>
      <p>exp(intercept + slope × ln(TVL)). The board uses this base model alone. The seven-day TVL change correlation with log(mcap/TVL) was −0.149; age correlation was −0.004. Neither produces a tilt. Chain-count correlation was −0.02. These fields are display context only.</p>
      <p>Leave-one-out error measures fit within the traded-token cohort, not accuracy for protocols without a recorded token. Snapshot records can be incomplete. Launch likelihood: <b>unknown</b>.</p>
    `;
  }

  function live() {
    const traded = data.live.slice().sort((a, b) => b.tvl_usd - a.tvl_usd);

    el('liveView').innerHTML = `
      <h2>Traded-token reference</h2>
      <p>Snapshot protocols with a positive recorded market cap, used to fit the TVL relationship. This is a calibration set, not the candidate board.</p>
      <div class="tablewrap">
        <table>
          <thead>
            <tr>
              <th>PROTOCOL</th>
              <th>CATEGORY</th>
              <th>CHAIN</th>
              <th>TVL</th>
              <th>MARKET CAP</th>
            </tr>
          </thead>
          <tbody>
            ${traded.map(protocol => `
              <tr>
                <td class="name">${protocol.name}<span class="slug">${protocol.slug}</span></td>
                <td>${protocol.category || '—'}</td>
                <td>${protocol.chains.slice(0, 2).join(', ')}</td>
                <td>${money(protocol.tvl_usd)}</td>
                <td>${money(protocol.mcap_usd)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function route() {
    const hash = location.hash.slice(1);

    if (hash.startsWith('detail=')) {
      el('watch').checked = false;
      tab('board');
      showDetail(decodeURIComponent(hash.slice(7)), false);
    } else if (hash === 'watchlist') {
      el('watch').checked = true;
      render();
      tab('board');
    } else if (hash === 'model' || hash === 'live') {
      el('watch').checked = false;
      tab(hash);
    } else {
      el('watch').checked = false;
      render();
      tab('board');
    }
  }

  document.querySelectorAll('th[data-sort]').forEach(heading => {
    heading.onclick = () => {
      sort = heading.dataset.sort;
      direction = -direction;
      render();
    };
  });

  for (const id of ['search', 'category', 'chain', 'minTvl']) {
    el(id).addEventListener('input', render);
  }

  el('watch').addEventListener('change', () => {
    location.hash = el('watch').checked ? 'watchlist' : 'board';
    render();
  });

  el('boardTab').onclick = () => {
    location.hash = 'board';
    tab('board');
  };

  el('modelTab').onclick = () => {
    location.hash = 'model';
    tab('model');
  };

  el('liveTab').onclick = () => {
    location.hash = 'live';
    tab('live');
  };

  window.onhashchange = route;
  render();
  route();
})();
