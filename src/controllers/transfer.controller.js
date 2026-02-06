import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Account from '../models/Account.js';
import Transfer from '../models/Transfer.js';
import User from '../models/User.js';

export const createTransfer = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { fromAccount, receiverEmail, amount, type = 'transfer', note, referenceId, password } = req.body;

    if (!fromAccount || !receiverEmail || !amount || !password) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'fromAccount, receiverEmail, amount and password are required.' });
    }
    if (amount <= 0) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Amount must be greater than zero.' });
    }

    // Verify password before proceeding
    const currentUser = await User.findById(req.user._id).session(session);
    if (!currentUser) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'User not found.' });
    }

    const passwordMatches = await bcrypt.compare(password, currentUser.password);
    if (!passwordMatches) {
      await session.abortTransaction();
      return res.status(401).json({ message: 'Invalid password. Transfer cancelled for security.' });
    }

    // Find sender account (must belong to current user)
    const from = await Account.findOne({ _id: fromAccount, user: req.user._id }).session(session);
    if (!from) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Sender account not found or you do not own this account.' });
    }

    // Find receiver by email
    const receiver = await User.findOne({ email: receiverEmail.toLowerCase().trim() }).session(session);
    if (!receiver) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Receiver email not found.' });
    }

    // Prevent self-transfer
    if (receiver._id.toString() === req.user._id.toString()) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Cannot transfer to your own account. Use account-to-account transfer instead.' });
    }

    // Get receiver's primary account
    const to = await Account.findOne({ user: receiver._id, isPrimary: true }).session(session);
    if (!to) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Receiver does not have an active primary account.' });
    }

    // Prevent transferring to same account (edge case)
    if (from._id.toString() === to._id.toString()) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Cannot transfer to the same account.' });
    }

    // Prevent negative balance for non-credit accounts
    if (from.type !== 'credit' && from.balance < amount) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Insufficient balance.' });
    }

    from.balance = from.balance - amount;
    to.balance = to.balance + amount;

    await from.save({ session });
    await to.save({ session });

    const transfer = await Transfer.create(
      [
        {
          user: req.user._id,
          fromAccount,
          toAccount: to._id,
          amount,
          type,
          status: 'completed',
          referenceId,
          note
        }
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({ transfer: transfer[0], from, to });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export const listTransfers = async (req, res, next) => {
  try {
    const { fromAccount, toAccount } = req.query;
    const filter = { user: req.user._id };
    if (fromAccount) filter.fromAccount = fromAccount;
    if (toAccount) filter.toAccount = toAccount;

    const transfers = await Transfer.find(filter)
      .sort({ createdAt: -1 })
      .populate('fromAccount toAccount', 'name type balance currency');

    res.json({ transfers });
  } catch (error) {
    next(error);
  }
};

export const getTransferById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const transfer = await Transfer.findOne({ _id: id, user: req.user._id }).populate(
      'fromAccount toAccount',
      'name type balance currency'
    );

    if (!transfer) {
      return res.status(404).json({ message: 'Transfer not found.' });
    }

    res.json({ transfer });
  } catch (error) {
    next(error);
  }
};

