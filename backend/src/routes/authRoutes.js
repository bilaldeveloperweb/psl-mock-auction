const express = require('express');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Team = require('../models/Team');
const { signToken } = require('../services/jwt');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'INVALID_INPUT' });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
  }

  const token = signToken({ userId: user._id.toString() });
  const team = user.teamId ? await Team.findById(user.teamId).lean() : null;

  return res.json({
    token,
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      teamId: user.teamId,
      team
    }
  });
});

router.get('/me', requireAuth, async (req, res) => {
  const Team = require('../models/Team');
  const team = req.user.teamId ? await Team.findById(req.user.teamId).lean() : null;
  res.json({
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
      teamId: req.user.teamId,
      team
    }
  });
});

module.exports = router;
