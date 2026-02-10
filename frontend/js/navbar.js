function renderNavbar(activePage) {
  const user = getUser();
  if (!user) return '';

  const isAdmin = user.role === 'admin';
  const teamName = user.team ? user.team.name : '';

  const links = isAdmin
    ? [
      { href: 'admin.html', label: 'Dashboard', key: 'admin' },
      { href: 'auction.html', label: 'Live Auction', key: 'auction' },
      { href: 'squads.html', label: 'Squads', key: 'squads' },
      { href: 'sold.html', label: 'Sold', key: 'sold' },
      { href: 'unsold.html', label: 'Unsold', key: 'unsold' },
      { href: 'retentions.html', label: 'Retentions', key: 'retentions' },
      { href: 'direct-signings.html', label: 'Direct Signings', key: 'direct-signings' },
    ]
    : [
      { href: 'team.html', label: 'My Team', key: 'team' },
      { href: 'auction.html', label: 'Live Auction', key: 'auction' },
      { href: 'squads.html', label: 'Squads', key: 'squads' },
      { href: 'sold.html', label: 'Sold', key: 'sold' },
      { href: 'unsold.html', label: 'Unsold', key: 'unsold' },
      { href: 'retentions.html', label: 'Retentions', key: 'retentions' },
      { href: 'direct-signings.html', label: 'Direct Signings', key: 'direct-signings' },
    ];

  const linksHtml = links.map(l =>
    `<a href="${l.href}" class="${l.key === activePage ? 'active' : ''}">${l.label}</a>`
  ).join('');

  const roleLabel = isAdmin ? 'ADMIN' : teamName;

  return `
  <nav class="navbar">
    <div class="nav-inner">
      <div class="brand">PSL AUCTION</div>
      <button class="hamburger" onclick="toggleNav()" aria-label="Menu">
        <span></span><span></span><span></span>
      </button>
      <div class="nav-links" id="navLinks">
        ${linksHtml}
        <span style="color:var(--text-muted);font-size:0.78rem;padding:0 8px;">|</span>
        <span style="font-size:0.78rem;color:var(--accent);">${roleLabel}</span>
        <button class="btn-logout" onclick="logout()">Logout</button>
      </div>
    </div>
  </nav>`;
}

function toggleNav() {
  const el = document.getElementById('navLinks');
  if (el) el.classList.toggle('open');
}

function injectNavbar(activePage) {
  const target = document.getElementById('navbar');
  if (target) target.innerHTML = renderNavbar(activePage);
}
