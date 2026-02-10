const Auction = require('../models/Auction');
const Player = require('../models/Player');
const Team = require('../models/Team');
const Bid = require('../models/Bid');

function getAuctionId() {
  return process.env.AUCTION_ID || 'main';
}

function pkrToCrore(amountPkr) {
  return amountPkr / 10000000;
}

async function getOrCreateAuction() {
  const auctionId = getAuctionId();
  let auction = await Auction.findOne({ auctionId });
  if (!auction) {
    auction = await Auction.create({ auctionId });
  }
  return auction;
}

async function getPublicAuctionState() {
  const auction = await getOrCreateAuction();
  const populated = await Auction.findById(auction._id)
    .populate('activePlayerId')
    .populate('lastBid.teamId')
    .lean();

  return {
    auctionId: populated.auctionId,
    status: populated.status,
    round: populated.round,
    activePlayer: populated.activePlayerId,
    lastBid: populated.lastBid?.teamId
      ? {
        team: populated.lastBid.teamId,
        amountPkr: populated.lastBid.amountPkr,
        at: populated.lastBid.at
      }
      : null,
    countdownEndsAt: populated.countdownEndsAt
  };
}

async function pickNextPlayer(round) {
  if (round === 'MAIN') {
    return Player.findOne({ status: 'PENDING' }).sort({ auctionOrder: 1 });
  }

  if (round === 'UNSOLD') {
    return Player.findOne({ status: 'PENDING' }).sort({ auctionOrder: 1 });
  }

  return null;
}

async function activateNextPlayer() {
  const auction = await getOrCreateAuction();
  if (auction.status !== 'RUNNING') {
    return { done: true };
  }

  const next = await pickNextPlayer(auction.round);
  if (!next) {
    if (auction.round === 'MAIN') {
      const unsoldCount = await Player.countDocuments({ status: 'UNSOLD' });
      if (unsoldCount > 0) {
        await prepareUnsoldRound();
        return activateNextPlayer();
      }
    }

    auction.status = 'ENDED';
    auction.activePlayerId = null;
    auction.lastBid = { teamId: null, amountPkr: null, at: null };
    auction.countdownEndsAt = null;
    await auction.save();
    return { done: true };
  }

  await Player.updateOne({ _id: next._id }, { $set: { status: 'ACTIVE' } });

  auction.activePlayerId = next._id;
  auction.lastBid = { teamId: null, amountPkr: null, at: null };
  auction.countdownEndsAt = null;
  await auction.save();

  return { done: false };
}

async function startAuction() {
  const auction = await getOrCreateAuction();
  if (auction.status === 'RUNNING') {
    return;
  }

  auction.status = 'RUNNING';
  await auction.save();

  await activateNextPlayer();
}

async function placeBid({ user, amountPkr }) {
  const auction = await getOrCreateAuction();
  if (auction.status !== 'RUNNING') {
    throw new Error('AUCTION_NOT_RUNNING');
  }
  if (user.role !== 'team') {
    throw new Error('ONLY_TEAM_CAN_BID');
  }

  const player = await Player.findById(auction.activePlayerId).lean();
  if (!player || player.status !== 'ACTIVE') {
    throw new Error('NO_ACTIVE_PLAYER');
  }

  const bidAmount = Number(amountPkr);
  if (!Number.isFinite(bidAmount) || bidAmount <= 0) {
    throw new Error('INVALID_BID');
  }

  const minAmount = auction.lastBid?.amountPkr ? auction.lastBid.amountPkr + 1000000 : player.basePricePkr;
  if (bidAmount < minAmount) {
    throw new Error('BID_TOO_LOW');
  }

  const team = await Team.findById(user.teamId);
  if (!team) {
    throw new Error('TEAM_NOT_FOUND');
  }

  if (team.squadCount >= 20) {
    throw new Error('SQUAD_FULL');
  }

  const isForeign = String(player.country).toLowerCase().trim() !== 'pakistan';
  if (isForeign && team.foreignCount >= 7) {
    throw new Error('FOREIGN_LIMIT');
  }

  const requiredCrore = pkrToCrore(bidAmount);
  if (team.purseRemainingPkrCrore < requiredCrore) {
    throw new Error('INSUFFICIENT_PURSE');
  }

  const now = new Date();
  auction.lastBid = { teamId: team._id, amountPkr: bidAmount, at: now };
  auction.countdownEndsAt = new Date(Date.now() + 30 * 1000);
  await auction.save();

  await Bid.create({
    auctionId: auction.auctionId,
    playerId: player._id,
    teamId: team._id,
    amountPkr: bidAmount,
    at: now
  });

  return;
}

async function finalizeIfExpired() {
  const auction = await getOrCreateAuction();
  if (auction.status !== 'RUNNING') {
    return { changed: false };
  }

  if (!auction.activePlayerId) {
    return { changed: false };
  }

  if (!auction.countdownEndsAt) {
    return { changed: false };
  }

  if (Date.now() < new Date(auction.countdownEndsAt).getTime()) {
    return { changed: false };
  }

  const player = await Player.findById(auction.activePlayerId);
  if (!player || player.status !== 'ACTIVE') {
    auction.countdownEndsAt = null;
    await auction.save();
    return { changed: true };
  }

  if (!auction.lastBid?.teamId) {
    player.status = 'UNSOLD';
    player.soldToTeamId = null;
    player.soldPricePkr = null;
    await player.save();

    auction.countdownEndsAt = null;
    auction.lastBid = { teamId: null, amountPkr: null, at: null };
    await auction.save();

    await activateNextPlayer();
    return { changed: true };
  }

  const team = await Team.findById(auction.lastBid.teamId);
  if (!team) {
    throw new Error('TEAM_NOT_FOUND');
  }

  const pricePkr = auction.lastBid.amountPkr;
  const priceCrore = pkrToCrore(pricePkr);

  const isForeign = String(player.country).toLowerCase().trim() !== 'pakistan';

  team.purseRemainingPkrCrore = Number((team.purseRemainingPkrCrore - priceCrore).toFixed(4));
  team.squadCount += 1;
  if (isForeign) team.foreignCount += 1;
  team.squad.push({
    name: player.name,
    country: player.country,
    role: player.role,
    source: 'Auction',
    pricePkr: pricePkr
  });
  await team.save();

  player.status = 'SOLD';
  player.soldToTeamId = team._id;
  player.soldPricePkr = pricePkr;
  await player.save();

  auction.countdownEndsAt = null;
  auction.lastBid = { teamId: null, amountPkr: null, at: null };
  await auction.save();

  await activateNextPlayer();
  return { changed: true };
}

async function prepareUnsoldRound() {
  const auction = await getOrCreateAuction();

  const unsold = await Player.find({ status: 'UNSOLD' }).sort({ updatedAt: 1 }).lean();
  if (unsold.length === 0) {
    auction.round = 'UNSOLD';
    await auction.save();
    return;
  }

  const startOrder = (await Player.countDocuments({})) + 1;
  const bulk = unsold.map((p, idx) => ({
    updateOne: {
      filter: { _id: p._id },
      update: { $set: { status: 'PENDING', auctionOrder: startOrder + idx } }
    }
  }));

  await Player.bulkWrite(bulk);

  auction.round = 'UNSOLD';
  await auction.save();
}

// ─── Admin: Start 10-sec timer for current active player ───
async function adminStartTimer() {
  const auction = await getOrCreateAuction();
  if (auction.status !== 'RUNNING' || !auction.activePlayerId) {
    throw new Error('NO_ACTIVE_PLAYER');
  }
  auction.countdownEndsAt = new Date(Date.now() + 10 * 1000);
  await auction.save();
}

// ─── Admin: Force sell active player to last bidder ───
async function adminSellPlayer() {
  const auction = await getOrCreateAuction();
  if (auction.status !== 'RUNNING' || !auction.activePlayerId) {
    throw new Error('NO_ACTIVE_PLAYER');
  }

  const player = await Player.findById(auction.activePlayerId);
  if (!player || player.status !== 'ACTIVE') {
    throw new Error('NO_ACTIVE_PLAYER');
  }

  if (!auction.lastBid?.teamId) {
    throw new Error('NO_BID_TO_SELL');
  }

  const team = await Team.findById(auction.lastBid.teamId);
  if (!team) throw new Error('TEAM_NOT_FOUND');

  const pricePkr = auction.lastBid.amountPkr;
  const priceCrore = pkrToCrore(pricePkr);
  const isForeign = String(player.country).toLowerCase().trim() !== 'pakistan';

  team.purseRemainingPkrCrore = Number((team.purseRemainingPkrCrore - priceCrore).toFixed(4));
  team.squadCount += 1;
  if (isForeign) team.foreignCount += 1;
  team.squad.push({
    name: player.name,
    country: player.country,
    role: player.role,
    source: 'Auction',
    pricePkr: pricePkr
  });
  await team.save();

  player.status = 'SOLD';
  player.soldToTeamId = team._id;
  player.soldPricePkr = pricePkr;
  await player.save();

  auction.countdownEndsAt = null;
  auction.lastBid = { teamId: null, amountPkr: null, at: null };
  await auction.save();

  await activateNextPlayer();
}

// ─── Admin: Skip / mark as unsold ───
async function adminSkipPlayer() {
  const auction = await getOrCreateAuction();
  if (auction.status !== 'RUNNING' || !auction.activePlayerId) {
    throw new Error('NO_ACTIVE_PLAYER');
  }

  const player = await Player.findById(auction.activePlayerId);
  if (!player || player.status !== 'ACTIVE') {
    throw new Error('NO_ACTIVE_PLAYER');
  }

  player.status = 'UNSOLD';
  player.soldToTeamId = null;
  player.soldPricePkr = null;
  await player.save();

  auction.countdownEndsAt = null;
  auction.lastBid = { teamId: null, amountPkr: null, at: null };
  await auction.save();

  await activateNextPlayer();
}

// ─── Admin: Full reset ───
const ORIGINAL_PURSES = {
  'Lahore Qalandars': 31.36,
  'Karachi Kings': 32.26,
  'Islamabad United': 34.60,
  'Peshawar Zalmi': 28.06,
  'Rawalpindi Express': 50.50,
  'Quetta Gladiators': 33.14,
  'Sialkot Stallionz': 30.34,
  'Hyderabad Kingsmen': 21.22,
};

async function resetAuction() {
  const auction = await getOrCreateAuction();

  // Reset all players to PENDING
  await Player.updateMany({}, {
    $set: { status: 'PENDING', soldToTeamId: null, soldPricePkr: null }
  });

  // Reset auction state
  auction.status = 'IDLE';
  auction.round = 'MAIN';
  auction.activePlayerId = null;
  auction.lastBid = { teamId: null, amountPkr: null, at: null };
  auction.countdownEndsAt = null;
  await auction.save();

  // Delete all bids
  const Bid = require('../models/Bid');
  await Bid.deleteMany({});

  // Reset all teams: remove Auction players from squad, restore purse & counts
  const teams = await Team.find({});
  for (const team of teams) {
    // Keep only Retention and Direct Signing players
    team.squad = team.squad.filter(p => p.source !== 'Auction');
    const foreignCount = team.squad.filter(p => p.country.toLowerCase().trim() !== 'pakistan').length;
    team.squadCount = team.squad.length;
    team.foreignCount = foreignCount;
    team.purseRemainingPkrCrore = ORIGINAL_PURSES[team.name] || team.purseTotalPkrCrore;
    await team.save();
  }
}

module.exports = {
  getAuctionId,
  getOrCreateAuction,
  getPublicAuctionState,
  startAuction,
  placeBid,
  finalizeIfExpired,
  adminStartTimer,
  adminSellPlayer,
  adminSkipPlayer,
  resetAuction
};
