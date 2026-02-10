(function () {
  if (!requireLogin()) return;
  injectNavbar('squads');
  loadSquads();
})();

async function loadSquads() {
  try {
    const res = await apiFetch('/api/teams/squads');
    const { squads } = await res.json();
    renderSquads(squads);
  } catch (err) {
    showToast('Failed to load squads', 'error');
  }
}

function renderSquads(squads) {
  const el = document.getElementById('squadsGrid');
  if (!squads || !squads.length) {
    el.innerHTML = '<div class="empty-state"><h3>No teams found</h3></div>';
    return;
  }

  el.innerHTML = squads.map(t => {
    const localCount = t.localCount || 0;
    const foreignCount = t.foreignCount || 0;
    const foreignLimit = t.foreignLimit || 7;

    const playersHtml = (t.squad && t.squad.length)
      ? t.squad.map(p => {
        const isForeign = p.country.toLowerCase().trim() !== 'pakistan';
        const typeBadge = isForeign
          ? '<span style="background:#e74c3c;color:#fff;font-size:0.65rem;padding:2px 6px;border-radius:4px;">Foreign</span>'
          : '<span style="background:#2ecc71;color:#fff;font-size:0.65rem;padding:2px 6px;border-radius:4px;">Local</span>';

        let sourceColor = '#3498db';
        if (p.source === 'Retention') sourceColor = '#f39c12';
        else if (p.source === 'Direct Signing') sourceColor = '#9b59b6';
        else if (p.source === 'Auction') sourceColor = '#1abc9c';
        const sourceBadge = `<span style="background:${sourceColor};color:#fff;font-size:0.65rem;padding:2px 6px;border-radius:4px;">${p.source}</span>`;

        const priceText = p.pricePkr > 0 ? `<span style="color:var(--accent-gold);font-size:0.75rem;font-weight:600;">${(p.pricePkr / 10000000).toFixed(2)} Cr</span>` : '';

        return `
            <div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div style="font-weight:600;font-size:0.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:60%;">${p.name}</div>
                <div style="display:flex;gap:3px;flex-shrink:0;">${typeBadge}${sourceBadge}</div>
              </div>
              <div style="font-size:0.68rem;color:var(--text-muted);margin-top:1px;">${p.country}${priceText ? ' &middot; ' + priceText : ''}</div>
            </div>`;
      }).join('')
      : '<div style="color:var(--text-muted);font-size:0.85rem;padding:12px 0;">No players yet</div>';

    return `
      <div class="team-card glass" style="max-height:480px;overflow-y:auto;">
        <div class="team-header-row">
          ${teamLogoHtml(t.name, 36)}
          <div class="team-name" style="font-size:0.95rem;margin-bottom:0;">${t.name}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px 10px;margin-bottom:10px;font-size:0.72rem;">
          <span style="color:var(--text-secondary);">Squad: <strong>${t.squadCount}</strong></span>
          <span style="color:#2ecc71;">Local: <strong>${localCount}</strong></span>
          <span style="color:#e74c3c;">Foreign: <strong>${foreignCount}/${foreignLimit}</strong></span>
          <span style="color:var(--accent-gold);">Purse: <strong>${t.purseRemainingPkrCrore.toFixed(2)}Cr</strong></span>
        </div>
        ${playersHtml}
      </div>
    `;
  }).join('');
}
