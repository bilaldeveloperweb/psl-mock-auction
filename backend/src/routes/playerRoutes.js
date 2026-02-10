const express = require('express');

const Player = require('../models/Player');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/sold', requireAuth, async (req, res) => {
  const sold = await Player.find({ status: 'SOLD' }).sort({ updatedAt: -1 }).populate('soldToTeamId').lean();
  res.json({ players: sold });
});

router.get('/unsold', requireAuth, async (req, res) => {
  const unsold = await Player.find({ status: 'UNSOLD' }).sort({ updatedAt: -1 }).lean();
  res.json({ players: unsold });
});

router.get('/pool', requireAuth, async (req, res) => {
  const pending = await Player.find({ status: { $in: ['PENDING', 'ACTIVE'] } })
    .sort({ auctionOrder: 1 })
    .lean();
  res.json({ players: pending });
});

module.exports = router;
