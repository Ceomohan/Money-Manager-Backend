import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Account from '../models/Account.js';

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

const parseDate = (value, fallback) => {
  const d = value ? new Date(value) : fallback;
  return Number.isNaN(d.getTime()) ? fallback : d;
};

export const createTransaction = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { amount, type, category, division, accountId, fromAccountId, toAccountId, note, occurredAt } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than zero.' });
    }
    if (!type || !['income', 'expense', 'transfer'].includes(type)) {
      return res.status(400).json({ message: 'Invalid transaction type.' });
    }
    if (!category) {
      return res.status(400).json({ message: 'Category is required.' });
    }
    if (!division || !['personal', 'office'].includes(division)) {
      return res.status(400).json({ message: 'Division must be personal or office.' });
    }

    // Require accountId for income/expense transactions
    if (type !== 'transfer' && !accountId) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Account is required for income and expense transactions.' });
    }

    let account = null;
    let from = null;
    let to = null;

    if (type === 'transfer') {
      if (!fromAccountId || !toAccountId) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Transfer requires fromAccountId and toAccountId.' });
      }
      if (fromAccountId === toAccountId) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Transfer accounts must be different.' });
      }

      from = await Account.findOne({ _id: fromAccountId, user: req.user._id }).session(session);
      to = await Account.findOne({ _id: toAccountId, user: req.user._id }).session(session);
      if (!from || !to) {
        await session.abortTransaction();
        return res.status(404).json({ message: 'Accounts not found.' });
      }
      if (from.type !== 'credit' && from.balance < amount) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Insufficient balance.' });
      }
      from.balance -= amount;
      to.balance += amount;
      await from.save({ session });
      await to.save({ session });
    } else {
      // accountId is required for income/expense (validated above)
      account = await Account.findOne({ _id: accountId, user: req.user._id }).session(session);
      if (!account) {
        await session.abortTransaction();
        return res.status(404).json({ message: 'Account not found or you do not own this account.' });
      }
      if (type === 'income') {
        account.balance += amount;
      } else if (type === 'expense') {
        if (account.type !== 'credit' && account.balance < amount) {
          await session.abortTransaction();
          return res.status(400).json({ message: 'Insufficient balance.' });
        }
        account.balance -= amount;
      }
      await account.save({ session });
    }

    const [transaction] = await Transaction.create(
      [
        {
          user: req.user._id,
          amount,
          type,
          category: category.trim(),
          division,
          account: type !== 'transfer' ? accountId : undefined,
          fromAccount: type === 'transfer' ? fromAccountId : undefined,
          toAccount: type === 'transfer' ? toAccountId : undefined,
          note: note?.trim(),
          occurredAt: parseDate(occurredAt, new Date())
        }
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({ transaction, account, from, to });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export const listTransactions = async (req, res, next) => {
  try {
    const { type, category, division, accountId, from, to } = req.query;
    const filter = { user: req.user._id };

    if (type) {
      filter.type = type;
    }
    if (category) {
      filter.category = category;
    }
    if (division) {
      filter.division = division;
    }
    if (accountId) {
      filter.$or = [{ account: accountId }, { fromAccount: accountId }, { toAccount: accountId }];
    }

    if (from || to) {
      filter.occurredAt = {};
      if (from) filter.occurredAt.$gte = parseDate(from);
      if (to) filter.occurredAt.$lte = parseDate(to);
    }

    const transactions = await Transaction.find(filter).sort({ occurredAt: -1, createdAt: -1 });
    res.json({ transactions });
  } catch (error) {
    next(error);
  }
};

export const updateTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findOne({ _id: id, user: req.user._id });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }

    const ageMs = Date.now() - transaction.createdAt.getTime();
    if (ageMs > TWELVE_HOURS_MS) {
      return res.status(400).json({ message: 'Edit window expired (12 hours).' });
    }

    const { amount, category, division, note, occurredAt } = req.body;

    if (amount !== undefined) {
      if (amount <= 0) return res.status(400).json({ message: 'Amount must be greater than zero.' });
      transaction.amount = amount;
    }
    if (category) transaction.category = category.trim();
    if (division) {
      if (!['personal', 'office'].includes(division)) {
        return res.status(400).json({ message: 'Division must be personal or office.' });
      }
      transaction.division = division;
    }
    if (note !== undefined) transaction.note = note?.trim();
    if (occurredAt) transaction.occurredAt = parseDate(occurredAt, transaction.occurredAt);

    await transaction.save();
    res.json({ transaction });
  } catch (error) {
    next(error);
  }
};

export const deleteTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await Transaction.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }
    res.json({ message: 'Transaction deleted.' });
  } catch (error) {
    next(error);
  }
};
