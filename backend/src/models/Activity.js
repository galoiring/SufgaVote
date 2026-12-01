import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    season: { type: String, index: true },
    type: {
      type: String,
      required: true,
      enum: [
        'vote', 'comment', 'couple_created', 'couple_registered', 'couple_deleted',
        'sufgania_created', 'entry_updated', 'photo_uploaded', 'phase_changed', 'trash_talk', 'award_picks',
        // legacy
        'voting_opened', 'voting_closed', 'results_published',
      ],
    },
    actor: { type: String, required: true },
    details: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

activitySchema.index({ createdAt: -1 });

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;
