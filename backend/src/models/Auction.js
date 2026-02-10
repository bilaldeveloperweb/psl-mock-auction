const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema(
  {
    auctionId: { type: String, required: true, unique: true },
    status: { type: String, required: true, enum: ['IDLE', 'RUNNING', 'ENDED'], default: 'IDLE' },
    round: { type: String, required: true, enum: ['MAIN', 'UNSOLD'], default: 'MAIN' },
    activePlayerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    lastBid: {
      teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      amountPkr: { type: Number, default: null },
      at: { type: Date, default: null }
    },
    countdownEndsAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Auction', auctionSchema);
