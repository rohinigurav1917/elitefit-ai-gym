import mongoose from 'mongoose';

const progressLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    weightKg: { type: Number },
    waterMl: { type: Number, default: 0 },
    proteinGrams: { type: Number, default: 0 },
    workoutCompleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('ProgressLog', progressLogSchema);