import mongoose from 'mongoose';

const coupleSchema = new mongoose.Schema(
  {
    season: { type: String, required: true, index: true },
    coupleName: {
      type: String,
      required: [true, 'Couple name is required'],
      trim: true,
      maxlength: 80,
    },
    partner1: { type: String, trim: true, maxlength: 40, default: '' },
    partner2: { type: String, trim: true, maxlength: 40, default: '' },
    loginCode: {
      type: String,
      required: [true, 'Login code is required'],
      unique: true,
      uppercase: true,
    },
    hasVoted: { type: Boolean, default: false },
    votedAt: { type: Date, default: null },
    registeredBy: { type: String, enum: ['self', 'admin'], default: 'admin' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

coupleSchema.virtual('sufgania', {
  ref: 'Sufgania',
  localField: '_id',
  foreignField: 'coupleId',
  justOne: true,
});

coupleSchema.index({ season: 1, coupleName: 1 }, { unique: true });

const Couple = mongoose.model('Couple', coupleSchema);

export default Couple;
