const bcrypt = require('bcryptjs');

const User = require('../models/User');

async function ensureAdminSeeded() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({
    email,
    passwordHash,
    role: 'admin',
    teamId: null
  });
}

module.exports = { ensureAdminSeeded };
