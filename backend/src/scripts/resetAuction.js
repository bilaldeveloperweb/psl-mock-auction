const dotenv = require('dotenv');
const mongoose = require('mongoose');
dotenv.config();

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  
  await db.collection('auctions').updateMany({}, { $set: { status: 'IDLE', activePlayerId: null, countdownEndsAt: null, 'lastBid.teamId': null, 'lastBid.amountPkr': null, 'lastBid.at': null } });
  await db.collection('players').updateMany({ status: 'ACTIVE' }, { $set: { status: 'PENDING' } });
  
  console.log('Auction reset to IDLE');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
