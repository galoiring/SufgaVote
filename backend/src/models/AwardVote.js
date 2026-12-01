import mongoose from 'mongoose';

/** One couple's pick for one joke award. */
const awardVoteSchema = new mongoose.Schema(
  {
    season: { type: String, required: true, index: true },
    voterCoupleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Couple', required: true },
    award: { type: String, required: true },
    sufganiaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sufgania', required: true },
  },
  { timestamps: true }
);

awardVoteSchema.index({ season: 1, voterCoupleId: 1, award: 1 }, { unique: true });

export default mongoose.model('AwardVote', awardVoteSchema);
