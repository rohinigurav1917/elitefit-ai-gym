import mongoose from 'mongoose';

const fitnessPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    goal: { type: String, required: true },
    level: { type: String, required: true },
    daysPerWeek: { type: Number, required: true },
    dietPreference: { type: String, default: 'High Protein Vegetarian' },
    equipment: { type: String, default: 'Full Gym' },
    targetCalories: { type: Number, default: 2000 },
    completedExercises: { type: [String], default: [] },
    planData: { type: Object, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('FitnessPlan', fitnessPlanSchema);