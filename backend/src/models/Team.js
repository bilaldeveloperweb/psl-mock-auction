const mongoose = require('mongoose');

const squadPlayerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    country: { type: String, required: true },
    role: { type: String, default: 'Cricketer' },
    source: { type: String, enum: ['Retention', 'Direct Signing', 'Auction'], required: true },
    pricePkr: { type: Number, default: 0 }
  },
  { _id: false }
);

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    purseTotalPkrCrore: { type: Number, required: true },
    purseRemainingPkrCrore: { type: Number, required: true },
    foreignCount: { type: Number, required: true, default: 0 },
    foreignLimit: { type: Number, default: 7 },
    squadCount: { type: Number, required: true, default: 0 },
    squad: [squadPlayerSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Team', teamSchema);
