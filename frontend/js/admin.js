(function () {
  if (!requireLogin()) return;
  if (!requireRole('admin')) return;
  injectNavbar('admin');
  loadDashboard();
})();

async function loadDashboard() {
  try {
    const [teamsRes, poolRes, soldRes, unsoldRes, stateRes] = await Promise.all([
      apiFetch('/api/teams'),
      apiFetch('/api/players/pool'),
      apiFetch('/api/players/sold'),
      apiFetch('/api/players/unsold'),
      apiFetch('/api/auction/state')
    ]);

    const { teams } = await teamsRes.json();
    const { players: pool } = await poolRes.json();
    const { players: sold } = await soldRes.json();
    const { players: unsold } = await unsoldRes.json();
    const { state } = await stateRes.json();

    renderStats(teams, pool, sold, unsold, state);
    renderTeams(teams);
    renderPool(pool);
    updateStartButton(state);
  } catch (err) {
    showToast('Failed to load dashboard', 'error');
  }
}

function renderStats(teams, pool, sold, unsold, state) {
  const el = document.getElementById('statsGrid');
  el.innerHTML = `
    <div class="stat-card glass">
      <div class="stat-label">Auction Status</div>
      <div class="stat-value" style="font-size:1.2rem;">${state.status}</div>
      <div class="stat-sub">Round: ${state.round}</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Teams</div>
      <div class="stat-value">${teams.length}</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Players in Pool</div>
      <div class="stat-value">${pool.length}</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Sold</div>
      <div class="stat-value">${sold.length}</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Unsold</div>
      <div class="stat-value">${unsold.length}</div>
    </div>
  `;
}

function renderTeams(teams) {
  const el = document.getElementById('teamsGrid');
  if (!teams.length) {
    el.innerHTML = '<div class="empty-state"><h3>No teams found</h3><p>Run the seed script first</p></div>';
    return;
  }
  el.innerHTML = teams.map(t => `
    <div class="team-card glass">
      <div class="team-header-row">
        ${teamLogoHtml(t.name, 48)}
        <div class="team-name" style="margin-bottom:0;">${t.name}</div>
      </div>
      <div class="team-stats">
        <div class="team-stat"><span>Purse Remaining</span><strong>${t.purseRemainingPkrCrore.toFixed(2)} Cr</strong></div>
        <div class="team-stat"><span>Total Purse</span><strong>${t.purseTotalPkrCrore.toFixed(2)} Cr</strong></div>
        <div class="team-stat"><span>Squad</span><strong>${t.squadCount} / 20</strong></div>
        <div class="team-stat"><span>Foreign</span><strong>${t.foreignCount} / 7</strong></div>
      </div>
    </div>
  `).join('');
}

function renderPool(pool) {
  const el = document.getElementById('poolBody');
  if (!pool.length) {
    el.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:40px;">No players in pool</td></tr>';
    return;
  }
  el.innerHTML = pool.map((p, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${p.name}</td>
      <td>${p.country}</td>
      <td>${p.role}</td>
      <td>${p.battingStyle || '—'}</td>
      <td>${p.bowlingStyle || '—'}</td>
      <td style="color:var(--accent-gold);font-weight:600;">${Number(p.basePricePkr).toLocaleString()}</td>
      <td><span class="badge badge-${p.status.toLowerCase()}">${p.status}</span></td>
    </tr>
  `).join('');
}

function updateStartButton(state) {
  const btn = document.getElementById('btnStartAuction');
  if (state.status === 'RUNNING') {
    btn.textContent = '● Auction Running';
    btn.disabled = true;
    btn.classList.remove('btn-green');
    btn.classList.add('btn-outline');
  } else if (state.status === 'ENDED') {
    btn.textContent = '✓ Auction Ended';
    btn.disabled = true;
    btn.classList.remove('btn-green');
    btn.classList.add('btn-outline');
  }
}

function startAuction() {
  window.location.href = 'auction.html';
}
