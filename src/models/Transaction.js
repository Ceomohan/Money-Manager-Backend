import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
    fromAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
    toAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
    amount: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ['income', 'expense', 'transfer'],
      required: true
    },
    category: { type: String, required: true, trim: true },
    division: { type: String, enum: ['personal', 'office'], required: true },
    note: { type: String, trim: true },
    occurredAt: { type: Date, required: true }
  },
  {
    timestamps: true
  }
);

transactionSchema.index({ user: 1, occurredAt: -1 });
transactionSchema.index({ user: 1, category: 1 });
transactionSchema.index({ user: 1, division: 1 });

export default mongoose.model('Transaction', transactionSchema);
