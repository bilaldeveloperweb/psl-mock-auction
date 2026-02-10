const DIRECT_SIGNINGS = [
  {
    team: 'Lahore Qalandars',
    players: [
      { name: 'Mustafizur Rahman', country: 'Bangladesh', role: 'Bowler' },
    ]
  },
  {
    team: 'Karachi Kings',
    players: [
      { name: 'Moeen Ali', country: 'England', role: 'All-Rounder' },
    ]
  },
  {
    team: 'Islamabad United',
    players: [
      { name: 'Devon Conway', country: 'New Zealand', role: 'Batsman' },
    ]
  },
  {
    team: 'Peshawar Zalmi',
    players: [
      { name: 'Jack Fraser-McGurk', country: 'Australia', role: 'All-Rounder' },
    ]
  },
  {
    team: 'Quetta Gladiators',
    players: [
      { name: 'Spencer Johnson', country: 'Australia', role: 'Bowler' },
    ]
  },
  {
    team: 'Sialkot Stallionz',
    players: [
      { name: 'Steve Smith', country: 'Australia', role: 'Batsman' },
    ]
  },
  {
    team: 'Hyderabad Kingsmen',
    players: [
      { name: 'Marnus Labuschagne', country: 'Australia', role: 'Batsman' },
    ]
  },
  {
    team: 'Rawalpindi Express',
    players: []
  }
];

function renderDirectSignings() {
  const el = document.getElementById('dsGrid');
  el.innerHTML = DIRECT_SIGNINGS.map(t => {
    const playersHtml = t.players.length
      ? t.players.map(p => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--glass-border);">
            <div>
              <div style="font-weight:600;">${p.name}</div>
              <div style="font-size:0.8rem;color:var(--text-secondary);">${p.country}</div>
            </div>
            <span class="badge badge-role">${p.role}</span>
          </div>
        `).join('')
      : '<div style="color:var(--text-muted);font-size:0.85rem;padding:12px 0;">No direct signings</div>';

    return `
      <div class="team-card glass" style="min-width:300px;">
        <div class="team-header-row">
          ${teamLogoHtml(t.team, 44)}
          <div class="team-name" style="margin-bottom:0;">${t.team}</div>
        </div>
        ${playersHtml}
      </div>
    `;
  }).join('');
}

(function () {
  if (!requireLogin()) return;
  injectNavbar('direct-signings');
  renderDirectSignings();
})();
