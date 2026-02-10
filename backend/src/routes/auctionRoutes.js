const express = require('express');

const { requireAuth, requireRole } = require('../middleware/auth');
const { getPublicAuctionState, startAuction } = require('../services/auctionEngine');

const router = express.Router();

router.get('/state', requireAuth, async (req, res) => {
  const state = await getPublicAuctionState();
  res.json({ state });
});

router.post('/start', requireAuth, requireRole('admin'), async (req, res) => {
  await startAuction();
  const state = await getPublicAuctionState();
  res.json({ state });
});

module.exports = router;
