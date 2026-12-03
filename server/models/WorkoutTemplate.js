import mongoose from 'mongoose';

const workoutTemplateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    goal: { type: String, required: true },
    level: { type: String, required: true },
    daysPerWeek: { type: Number, required: true },
    dietPreference: { type: String, default: 'High Protein Vegetarian' },
    equipment: { type: String, default: 'Full Gym' },
    planData: { type: Object, required: true },
    createdBy: { type: String, default: 'Coach Admin' },
  },
  { timestamps: true }
);

export default mongoose.model('WorkoutTemplate', workoutTemplateSchema);