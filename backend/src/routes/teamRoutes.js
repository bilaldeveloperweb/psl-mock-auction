const express = require('express');

const Team = require('../models/Team');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const teams = await Team.find({}).sort({ name: 1 }).lean();
  res.json({ teams });
});

router.get('/squads', requireAuth, async (req, res) => {
  const teams = await Team.find({}).sort({ name: 1 }).lean();
  const squads = teams.map(t => ({
    _id: t._id,
    name: t.name,
    squad: t.squad || [],
    squadCount: t.squadCount,
    foreignCount: t.foreignCount,
    foreignLimit: t.foreignLimit || 7,
    localCount: t.squadCount - t.foreignCount,
    purseRemainingPkrCrore: t.purseRemainingPkrCrore,
    purseTotalPkrCrore: t.purseTotalPkrCrore
  }));
  res.json({ squads });
});

router.get('/me', requireAuth, requireRole('team'), async (req, res) => {
  const team = await Team.findById(req.user.teamId).lean();
  res.json({ team });
});

module.exports = router;
