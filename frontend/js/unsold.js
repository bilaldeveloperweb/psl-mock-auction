(function () {
  if (!requireLogin()) return;
  injectNavbar('unsold');
  loadUnsold();
})();

async function loadUnsold() {
  try {
    const res = await apiFetch('/api/players/unsold');
    const { players } = await res.json();
    const el = document.getElementById('unsoldGrid');

    if (!players.length) {
      el.innerHTML = '<div class="empty-state"><h3>No unsold players</h3><p>All players have been sold or the auction hasn\'t started yet.</p></div>';
      return;
    }

    el.innerHTML = players.map(p => `
      <div class="player-card glass">
        <div class="p-name">${p.name}</div>
        <div class="p-country">${p.country}</div>
        <span class="badge badge-role p-role">${p.role}</span>
        <div class="p-price">$${p.basePriceUsd.toLocaleString()}</div>
        <span class="badge badge-unsold" style="margin-top:8px;">UNSOLD</span>
      </div>
    `).join('');
  } catch (err) {
    showToast('Failed to load unsold players', 'error');
  }
}
