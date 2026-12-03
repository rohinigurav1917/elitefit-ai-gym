import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    targetWeightKg: { type: Number, default: null },
    dietNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);