import Account from '../models/Account.js';

export const createAccount = async (req, res, next) => {
  try {
    const { name, type, isPrimary } = req.body;

    if (!name || !type) {
      return res.status(400).json({ message: 'Name and type are required.' });
    }

    const account = await Account.create({
      user: req.user._id,
      name: name.trim(),
      type,
      isPrimary: Boolean(isPrimary)
    });

    if (account.isPrimary) {
      await Account.updateMany(
        { user: req.user._id, _id: { $ne: account._id } },
        { $set: { isPrimary: false } }
      );
    }

    res.status(201).json({ account });
  } catch (error) {
    next(error);
  }
};

export const listAccounts = async (req, res, next) => {
  try {
    const accounts = await Account.find({ user: req.user._id }).sort({ createdAt: 1 });
    res.json({ accounts });
  } catch (error) {
    next(error);
  }
};

export const updateAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, type, isPrimary } = req.body;

    const account = await Account.findOne({ _id: id, user: req.user._id });
    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    if (name) account.name = name.trim();
    if (type) account.type = type;
    if (typeof isPrimary === 'boolean') account.isPrimary = isPrimary;

    await account.save();

    if (account.isPrimary) {
      await Account.updateMany(
        { user: req.user._id, _id: { $ne: account._id } },
        { $set: { isPrimary: false } }
      );
    }

    res.json({ account });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    const account = await Account.findOneAndDelete({ _id: id, user: req.user._id });

    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    res.json({ message: 'Account deleted.' });
  } catch (error) {
    next(error);
  }
};

