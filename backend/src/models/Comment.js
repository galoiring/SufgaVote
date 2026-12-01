import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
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
    commentText: {
      type: String,
      required: true,
      maxlength: 500,
      minlength: 1,
      trim: true,
    },
  },
  { timestamps: true }
);

commentSchema.virtual('voter', {
  ref: 'Couple',
  localField: 'voterCoupleId',
  foreignField: '_id',
  justOne: true,
});

commentSchema.virtual('sufgania', {
  ref: 'Sufgania',
  localField: 'sufganiaId',
  foreignField: '_id',
  justOne: true,
});

commentSchema.index({ voterCoupleId: 1, sufganiaId: 1 }, { unique: true });
commentSchema.index({ sufganiaId: 1 });

const Comment = mongoose.model('Comment', commentSchema);

export default Comment;
