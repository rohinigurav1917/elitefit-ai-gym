import mongoose from 'mongoose';

const gymAnnouncementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    badge: { type: String, default: 'New' },
    createdBy: { type: String, default: 'Coach Admin' },
  },
  { timestamps: true }
);

export default mongoose.model('GymAnnouncement', gymAnnouncementSchema);