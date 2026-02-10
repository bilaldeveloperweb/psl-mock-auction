const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema(
  {
    auctionId: { type: String, required: true, index: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    amountPkr: { type: Number, required: true },
    at: { type: Date, required: true }
  },
  { timestamps: false }
);

bidSchema.index({ auctionId: 1, playerId: 1, at: -1 });

module.exports = mongoose.model('Bid', bidSchema);
