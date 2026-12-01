import mongoose from 'mongoose';

const sufganiaSchema = new mongoose.Schema(
  {
    season: { type: String, required: true, index: true },
    // Optional during pre-registration - couples can name it later
    name: { type: String, trim: true, maxlength: 60, default: '' },
    description: { type: String, trim: true, maxlength: 280, default: '' },
    entryNumber: { type: Number, min: 1 },
    coupleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Couple',
      required: [true, 'Couple ID is required'],
    },
    photoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Photo', default: null },
    // Legacy (2025) disk based photo path
    photoUrl: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

sufganiaSchema.virtual('couple', {
  ref: 'Couple',
  localField: 'coupleId',
  foreignField: '_id',
  justOne: true,
});

// One sufgania per couple
sufganiaSchema.index({ coupleId: 1 }, { unique: true });
sufganiaSchema.index({ season: 1, entryNumber: 1 });

const Sufgania = mongoose.model('Sufgania', sufganiaSchema);

export default Sufgania;
