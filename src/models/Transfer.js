import mongoose from 'mongoose';

const transferSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fromAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    toAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    amount: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ['transfer', 'adjustment'],
      default: 'transfer'
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed'
    },
    referenceId: { type: String, trim: true },
    note: { type: String, trim: true }
  },
  {
    timestamps: true
  }
);

transferSchema.index({ user: 1, createdAt: -1 });
transferSchema.index({ fromAccount: 1 });
transferSchema.index({ toAccount: 1 });

export default mongoose.model('Transfer', transferSchema);

