import mongoose from 'mongoose';

// Photos are stored in MongoDB so they survive server restarts and redeploys
// (Render's free tier has an ephemeral disk).
const photoSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

const Photo = mongoose.model('Photo', photoSchema);

export default Photo;
