import mongoose from 'mongoose';

export const CATEGORIES = ['taste', 'creativity', 'presentation'];

const voteSchema = new mongoose.Schema(
  {
    season: { type: String, required: true, index: true },
    voterCoupleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Couple',
      required: true,
    },
    sufganiaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sufgania',
      required: true,
    },
    category: { type: String, required: true, enum: CATEGORIES },
    rank: { type: Number, required: true, min: 1 },
    // How many entries the voter ranked in this category (used to normalise points)
    outOf: { type: Number, min: 1 },
  },
  { timestamps: true }
);

voteSchema.index({ voterCoupleId: 1, sufganiaId: 1, category: 1 }, { unique: true });
voteSchema.index({ sufganiaId: 1 });

const Vote = mongoose.model('Vote', voteSchema);

export default Vote;
