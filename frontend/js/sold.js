(function () {
  if (!requireLogin()) return;
  injectNavbar('sold');
  loadSold();
})();

async function loadSold() {
  try {
    const res = await apiFetch('/api/players/sold');
    const { players } = await res.json();
    const el = document.getElementById('soldBody');

    if (!players.length) {
      el.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:40px;">No players sold yet</td></tr>';
      return;
    }

    el.innerHTML = players.map((p, i) => {
      const teamName = p.soldToTeamId?.name || '—';
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${p.name}</td>
          <td>${p.country}</td>
          <td><span class="badge badge-role">${p.role}</span></td>
          <td>${Number(p.basePricePkr).toLocaleString()}</td>
          <td style="color:var(--accent-gold);font-weight:600;">${Number(p.soldPricePkr || 0).toLocaleString()}</td>
          <td style="color:var(--accent-green);">${teamName}</td>
        </tr>`;
    }).join('');
  } catch (err) {
    showToast('Failed to load sold players', 'error');
  }
}
