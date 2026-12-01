import mongoose from 'mongoose';

const trashTalkSchema = new mongoose.Schema(
  {
    season: { type: String, required: true, index: true },
    fromCoupleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Couple', required: true },
    toCoupleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 140 },
    anonymous: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('TrashTalk', trashTalkSchema);
