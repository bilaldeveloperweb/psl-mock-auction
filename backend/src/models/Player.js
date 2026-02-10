const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    battingStyle: { type: String, default: '' },
    bowlingStyle: { type: String, default: '' },
    basePricePkr: { type: Number, required: true },
    status: { type: String, required: true, enum: ['PENDING', 'ACTIVE', 'SOLD', 'UNSOLD'], default: 'PENDING' },
    auctionOrder: { type: Number, required: true },
    soldToTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    soldPricePkr: { type: Number, default: null }
  },
  { timestamps: true }
);

playerSchema.index({ status: 1, auctionOrder: 1 });

module.exports = mongoose.model('Player', playerSchema);
