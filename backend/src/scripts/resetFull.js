const dotenv = require('dotenv');
const mongoose = require('mongoose');
dotenv.config();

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

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const Team = require('../models/Team');
  const Player = require('../models/Player');
  const Auction = require('../models/Auction');
  const Bid = require('../models/Bid');

  // Reset players
  await Player.updateMany({}, { $set: { status: 'PENDING', soldToTeamId: null, soldPricePkr: null } });

  // Reset auction
  await Auction.updateMany({}, { $set: { status: 'IDLE', round: 'MAIN', activePlayerId: null, countdownEndsAt: null, 'lastBid.teamId': null, 'lastBid.amountPkr': null, 'lastBid.at': null } });

  // Delete bids
  await Bid.deleteMany({});

  // Reset teams: remove Auction players, restore purse
  const teams = await Team.find({});
  for (const team of teams) {
    team.squad = team.squad.filter(p => p.source !== 'Auction');
    team.foreignCount = team.squad.filter(p => p.country.toLowerCase().trim() !== 'pakistan').length;
    team.squadCount = team.squad.length;
    team.purseRemainingPkrCrore = ORIGINAL_PURSES[team.name] || team.purseTotalPkrCrore;
    await team.save();
  }

  console.log('Full reset done - teams, players, auction, bids all restored');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
