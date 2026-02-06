import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true }, // e.g., Cash, Bank, UPI, Wallet
    type: {
      type: String,
      enum: ['cash', 'bank', 'digital', 'credit'],
      required: true
    },
    balance: { type: Number, default: 0 },
    currency: { type: String, default: 'INR', trim: true },
    isPrimary: { type: Boolean, default: false }
  },
  {
    timestamps: true
  }
);

accountSchema.index({ user: 1, createdAt: -1 });
accountSchema.index({ user: 1, isPrimary: 1 });

export default mongoose.model('Account', accountSchema);
