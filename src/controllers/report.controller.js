import Transaction from '../models/Transaction.js';

const buildMatchStage = (userId, { from, to, category, division }) => {
  const match = { user: userId };
  if (from || to) {
    match.occurredAt = {};
    if (from) match.occurredAt.$gte = new Date(from);
    if (to) match.occurredAt.$lte = new Date(to);
  }
  if (category) match.category = category;
  if (division) match.division = division;
  return match;
};

const sumIncomeExpense = {
  totalIncome: {
    $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] }
  },
  totalExpense: {
    $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] }
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const match = buildMatchStage(req.user._id, req.query);
    const [result] = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          ...sumIncomeExpense
        }
      },
      {
        $project: {
          _id: 0,
          totalIncome: 1,
          totalExpense: 1,
          balance: { $subtract: ['$totalIncome', '$totalExpense'] }
        }
      }
    ]);
    res.json(result || { totalIncome: 0, totalExpense: 0, balance: 0 });
  } catch (error) {
    next(error);
  }
};

export const getMonthly = async (req, res, next) => {
  try {
    const match = buildMatchStage(req.user._id, req.query);
    const data = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: { year: { $year: '$occurredAt' }, month: { $month: '$occurredAt' } },
          ...sumIncomeExpense
        }
      },
      {
        $project: {
          _id: 0,
          year: '$_id.year',
          month: '$_id.month',
          totalIncome: 1,
          totalExpense: 1,
          balance: { $subtract: ['$totalIncome', '$totalExpense'] }
        }
      },
      { $sort: { year: 1, month: 1 } }
    ]);
    res.json({ monthly: data });
  } catch (error) {
    next(error);
  }
};

export const getYearly = async (req, res, next) => {
  try {
    const match = buildMatchStage(req.user._id, req.query);
    const data = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: { year: { $year: '$occurredAt' } },
          ...sumIncomeExpense
        }
      },
      {
        $project: {
          _id: 0,
          year: '$_id.year',
          totalIncome: 1,
          totalExpense: 1,
          balance: { $subtract: ['$totalIncome', '$totalExpense'] }
        }
      },
      { $sort: { year: 1 } }
    ]);
    res.json({ yearly: data });
  } catch (error) {
    next(error);
  }
};

export const getByCategory = async (req, res, next) => {
  try {
    const match = buildMatchStage(req.user._id, req.query);
    const data = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$category',
          ...sumIncomeExpense
        }
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          totalIncome: 1,
          totalExpense: 1,
          balance: { $subtract: ['$totalIncome', '$totalExpense'] }
        }
      },
      { $sort: { totalExpense: -1, totalIncome: -1 } }
    ]);
    res.json({ categories: data });
  } catch (error) {
    next(error);
  }
};

export const getByDivision = async (req, res, next) => {
  try {
    const match = buildMatchStage(req.user._id, req.query);
    const data = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$division',
          ...sumIncomeExpense
        }
      },
      {
        $project: {
          _id: 0,
          division: '$_id',
          totalIncome: 1,
          totalExpense: 1,
          balance: { $subtract: ['$totalIncome', '$totalExpense'] }
        }
      }
    ]);
    res.json({ divisions: data });
  } catch (error) {
    next(error);
  }
};
