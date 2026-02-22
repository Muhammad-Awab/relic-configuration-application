const Expense = require('../models/Expense');

// ============ EXPENSE CRUD OPERATIONS ============

// Record new expense
exports.recordExpense = async (req, res) => {
  try {
    const {
      shop,
      description,
      category,
      amount,
      paymentMethod,
      paymentDate,
      relatedItem,
      attachmentUrl,
      notes,
      recordedBy
    } = req.body;

    // Validation
    if (!shop || !description || !category || !amount || !paymentDate) {
      return res.status(400).json({
        message: 'Shop, description, category, amount, and payment date are required'
      });
    }

    // Validate amount
    if (amount <= 0) {
      return res.status(400).json({
        message: 'Amount must be greater than 0'
      });
    }

    // Validate category
    const validCategories = [
      'rent',
      'utilities',
      'salary',
      'inventory',
      'maintenance',
      'advertising',
      'transport',
      'supplies',
      'other'
    ];

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        message: `Category must be one of: ${validCategories.join(', ')}`
      });
    }

    const expense = new Expense({
      shop,
      description,
      category,
      amount,
      paymentMethod: paymentMethod || 'cash',
      paymentDate,
      relatedItem,
      attachmentUrl,
      notes,
      recordedBy,
      isActive: true
    });

    await expense.save();

    res.status(201).json({
      message: 'Expense recorded successfully',
      expense
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all expenses for a shop
exports.getExpenses = async (req, res) => {
  try {
    const { shop, category, startDate, endDate } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    let filter = { shop, isActive: true };

    if (category) {
      filter.category = category;
    }

    if (startDate && endDate) {
      filter.paymentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const expenses = await Expense.find(filter)
      .populate('relatedItem', 'name')
      .populate('recordedBy', 'name email')
      .populate('shop', 'name')
      .sort({ paymentDate: -1 });

    // Calculate total expenses
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    res.status(200).json({
      count: expenses.length,
      totalExpenses,
      expenses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single expense
exports.getExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const expense = await Expense.findById(id)
      .populate('relatedItem', 'name category')
      .populate('recordedBy', 'name email')
      .populate('shop', 'name');

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    res.status(200).json({ expense });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update expense
exports.updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Validate amount if provided
    if (updateData.amount !== undefined && updateData.amount <= 0) {
      return res.status(400).json({
        message: 'Amount must be greater than 0'
      });
    }

    const expense = await Expense.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('relatedItem', 'name')
      .populate('recordedBy', 'name email');

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    res.status(200).json({
      message: 'Expense updated successfully',
      expense
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete expense
exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    res.status(200).json({
      message: 'Expense deleted successfully',
      expense
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ ANALYTICS ============

// Get expenses by category
exports.getExpensesByCategory = async (req, res) => {
  try {
    const { shop, startDate, endDate } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    let matchStage = { shop: ObjectId(shop), isActive: true };

    if (startDate && endDate) {
      matchStage.paymentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const expensesByCategory = await Expense.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.status(200).json({
      expensesByCategory
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get daily expense summary
exports.getDailyExpenseSummary = async (req, res) => {
  try {
    const { shop, month, year } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const dailySummary = await Expense.aggregate([
      {
        $match: {
          shop: ObjectId(shop),
          isActive: true,
          paymentDate: {
            $gte: startDate,
            $lte: endDate
          }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      month,
      year,
      dailySummary
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get total expenses for period
exports.getTotalExpenses = async (req, res) => {
  try {
    const { shop, startDate, endDate } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    let filter = {
      shop,
      isActive: true
    };

    if (startDate && endDate) {
      filter.paymentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const expenses = await Expense.find(filter);
    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    res.status(200).json({
      count: expenses.length,
      totalAmount,
      period: { startDate, endDate }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get expenses for specific date
exports.getExpensesByDate = async (req, res) => {
  try {
    const { shop, date } = req.query;

    if (!shop || !date) {
      return res.status(400).json({
        message: 'Shop and date are required'
      });
    }

    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    const expenses = await Expense.find({
      shop,
      isActive: true,
      paymentDate: {
        $gte: startDate,
        $lte: endDate
      }
    }).populate('recordedBy', 'name')
      .sort({ paymentDate: -1 });

    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    res.status(200).json({
      date,
      count: expenses.length,
      total,
      expenses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
