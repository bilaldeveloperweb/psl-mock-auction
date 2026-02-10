const RETENTIONS = [
  {
    team: 'Lahore Qalandars',
    players: [
      { name: 'Shaheen Afridi', country: 'Pakistan', role: 'Bowler' },
      { name: 'Abdullah Shafique', country: 'Pakistan', role: 'Batsman' },
      { name: 'Sikandar Raza', country: 'Zimbabwe', role: 'All-Rounder' },
      { name: 'Mohammad Naeem', country: 'Pakistan', role: 'Bowler' },
    ]
  },
  {
    team: 'Karachi Kings',
    players: [
      { name: 'Hasan Ali', country: 'Pakistan', role: 'Bowler' },
      { name: 'Abbas Afridi', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Khushdil Shah', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Saad Baig', country: 'Pakistan', role: 'Wicket-Keeper' },
    ]
  },
  {
    team: 'Islamabad United',
    players: [
      { name: 'Shadab Khan', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Salman Irshad', country: 'Pakistan', role: 'Bowler' },
      { name: 'Andries Gous', country: 'South Africa', role: 'Wicket-Keeper' },
    ]
  },
  {
    team: 'Peshawar Zalmi',
    players: [
      { name: 'Babar Azam', country: 'Pakistan', role: 'Batsman' },
      { name: 'Sufyan Muqeem', country: 'Pakistan', role: 'Bowler' },
      { name: 'Abdul Samad', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Ali Raza', country: 'Pakistan', role: 'Bowler' },
    ]
  },
  {
    team: 'Quetta Gladiators',
    players: [
      { name: 'Abrar Ahmed', country: 'Pakistan', role: 'Bowler' },
      { name: 'Usman Tariq', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Hasan Nawaz', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Shamyl Hussain', country: 'Pakistan', role: 'Batsman' },
    ]
  },
  {
    team: 'Sialkot Stallionz',
    players: [
      { name: 'Mohammad Nawaz', country: 'Pakistan', role: 'All-Rounder' },
      { name: 'Salman Mirza', country: 'Pakistan', role: 'Bowler' },
      { name: 'Ahmed Daniyal', country: 'Pakistan', role: 'Bowler' },
      { name: 'Saad Masood', country: 'Pakistan', role: 'Batsman' },
    ]
  },
  {
    team: 'Hyderabad Kingsmen',
    players: [
      { name: 'Saim Ayub', country: 'Pakistan', role: 'Batsman' },
      { name: 'Usman Khan', country: 'Pakistan', role: 'Batsman' },
      { name: 'Akif Javed', country: 'Pakistan', role: 'Bowler' },
      { name: 'Maaz Sadaqat', country: 'Pakistan', role: 'Bowler' },
    ]
  },
  {
    team: 'Rawalpindi Express',
    players: []
  }
];

function renderRetentions() {
  const el = document.getElementById('retentionsGrid');
  el.innerHTML = RETENTIONS.map(t => {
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
      : '<div style="color:var(--text-muted);font-size:0.85rem;padding:12px 0;">No retentions</div>';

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
  injectNavbar('retentions');
  renderRetentions();
})();
