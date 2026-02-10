// ─── Single source of truth for team logos ───
// Official PSL teams: Wikipedia logo URLs
// New teams: inline SVG data URI placeholders
const TEAM_LOGOS = {
  'Lahore Qalandars': 'https://upload.wikimedia.org/wikipedia/en/5/5b/Lahore_Qalandars_Logo.png',
  'Karachi Kings': 'https://upload.wikimedia.org/wikipedia/en/7/74/Karachi_Kings_Logo.png',
  'Islamabad United': 'https://upload.wikimedia.org/wikipedia/en/0/09/Islamabad_United_Logo.png',
  'Peshawar Zalmi': 'https://upload.wikimedia.org/wikipedia/en/8/81/Peshawar_Zalmi_Logo.png',
  'Quetta Gladiators': 'https://upload.wikimedia.org/wikipedia/en/1/1c/Quetta_Gladiators_Logo.png',
  'Rawalpindi Express': _svgPlaceholder('RE', '#e74c3c', '#c0392b'),
  'Sialkot Stallionz': _svgPlaceholder('SS', '#8e44ad', '#6c3483'),
  'Hyderabad Kingsmen': _svgPlaceholder('HK', '#d4ac0d', '#b7950b'),
};

// Generate clean SVG data-URI placeholder for new teams
function _svgPlaceholder(initials, bg, border) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="56" fill="${bg}" stroke="${border}" stroke-width="4"/>
    <text x="60" y="68" text-anchor="middle" font-family="Arial,sans-serif" font-size="38" font-weight="bold" fill="#fff">${initials}</text>
    <path d="M60 12 Q62 20 60 28 Q58 20 60 12Z" fill="rgba(255,255,255,0.3)" transform="rotate(-30,60,60)"/>
    <ellipse cx="60" cy="100" rx="18" ry="4" fill="rgba(255,255,255,0.15)"/>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

/**
 * Returns an <img> HTML string for the team logo.
 * Falls back to initials circle if image fails to load.
 * @param {string} teamName - Exact team name
 * @param {number} size - Width in px (default 48)
 * @returns {string} HTML string
 */
function teamLogoHtml(teamName, size) {
  size = size || 48;
  const url = TEAM_LOGOS[teamName];
  const initials = (teamName || '')
    .split(' ')
    .map(w => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  if (url) {
    return `<img
      src="${url}"
      alt="${teamName}"
      class="team-logo"
      width="${size}"
      height="${size}"
      loading="lazy"
      onerror="this.outerHTML='<span class=\\'team-logo-fallback\\' style=\\'width:${size}px;height:${size}px;\\'>${initials}</span>'"
    />`;
  }

  return `<span class="team-logo-fallback" style="width:${size}px;height:${size}px;">${initials}</span>`;
}
