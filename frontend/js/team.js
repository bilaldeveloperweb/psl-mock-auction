(function () {
  if (!requireLogin()) return;
  if (!requireRole('team')) return;
  injectNavbar('team');
  loadTeamDashboard();
})();

async function loadTeamDashboard() {
  try {
    const teamRes = await apiFetch('/api/teams/me');
    const { team } = await teamRes.json();

    if (!team) {
      showToast('Team not found', 'error');
      return;
    }

    document.getElementById('teamTitle').innerHTML = `<span style="display:inline-flex;align-items:center;gap:12px;">${teamLogoHtml(team.name, 56)} ${team.name}</span>`;
    document.getElementById('teamSub').textContent = 'Your squad overview and auction stats';

    renderTeamStats(team);
    renderSquad(team.squad || []);
  } catch (err) {
    showToast('Failed to load team data', 'error');
  }
}

function renderTeamStats(team) {
  const el = document.getElementById('teamStats');
  const localCount = team.squadCount - team.foreignCount;
  const spent = (team.purseTotalPkrCrore - team.purseRemainingPkrCrore).toFixed(2);
  el.innerHTML = `
    <div class="stat-card glass">
      <div class="stat-label">Purse Remaining</div>
      <div class="stat-value">${team.purseRemainingPkrCrore.toFixed(2)}</div>
      <div class="stat-sub">PKR Crore</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Spent</div>
      <div class="stat-value">${spent}</div>
      <div class="stat-sub">PKR Crore</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Squad Size</div>
      <div class="stat-value">${team.squadCount}</div>
      <div class="stat-sub">Min 16 – Max 20</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Local</div>
      <div class="stat-value">${localCount}</div>
      <div class="stat-sub">Pakistani players</div>
    </div>
    <div class="stat-card glass">
      <div class="stat-label">Foreign</div>
      <div class="stat-value">${team.foreignCount} / 7</div>
      <div class="stat-sub">Max 7 allowed</div>
    </div>
  `;
}

function renderSquad(squad) {
  const el = document.getElementById('squadBody');
  if (!squad.length) {
    el.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:40px;">No players in squad yet</td></tr>';
    return;
  }
  el.innerHTML = squad.map((p, i) => {
    const isForeign = p.country.toLowerCase().trim() !== 'pakistan';
    const typeBadge = isForeign
      ? '<span style="background:#e74c3c;color:#fff;font-size:0.7rem;padding:2px 6px;border-radius:4px;">Foreign</span>'
      : '<span style="background:#2ecc71;color:#fff;font-size:0.7rem;padding:2px 6px;border-radius:4px;">Local</span>';
    let sourceColor = '#3498db';
    if (p.source === 'Retention') sourceColor = '#f39c12';
    else if (p.source === 'Direct Signing') sourceColor = '#9b59b6';
    const sourceBadge = `<span style="background:${sourceColor};color:#fff;font-size:0.7rem;padding:2px 6px;border-radius:4px;">${p.source}</span>`;
    const price = p.pricePkr > 0 ? `${(p.pricePkr / 10000000).toFixed(2)} Cr` : '—';
    return `
    <tr>
      <td>${i + 1}</td>
      <td>${p.name}</td>
      <td>${p.country}</td>
      <td>${typeBadge} ${sourceBadge}</td>
      <td>${p.role}</td>
      <td style="color:var(--accent-gold);font-weight:600;">${price}</td>
    </tr>`;
  }).join('');
}
