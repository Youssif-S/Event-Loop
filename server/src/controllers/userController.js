import { User } from '../models/User.js';
import { Event } from '../models/Event.js';

/**
 * Add an event to user's favorites
 */
export async function addToFavorites(req, res, next) {
  try {
    const userId = req.user.id;
    const { eventId } = req.params;

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already in favorites
    if (user.favorites.includes(eventId)) {
      return res.status(400).json({ message: 'Event already in favorites' });
    }

    user.favorites.push(eventId);
    await user.save();

    res.status(200).json({ 
      message: 'Event added to favorites',
      favorites: user.favorites
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Remove an event from user's favorites
 */
export async function removeFromFavorites(req, res, next) {
  try {
    const userId = req.user.id;
    const { eventId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if event is in favorites
    if (!user.favorites.includes(eventId)) {
      return res.status(400).json({ message: 'Event not in favorites' });
    }

    user.favorites = user.favorites.filter(id => id.toString() !== eventId);
    await user.save();

    res.status(200).json({ 
      message: 'Event removed from favorites',
      favorites: user.favorites
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get user's favorite events
 */
export async function getFavorites(req, res, next) {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId)
      .populate('favorites')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ 
      favorites: user.favorites || []
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get user's wallet balance and transaction history
 */
export async function getWallet(req, res) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Get query parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const type = req.query.type; // 'topup', 'payment', 'refund'
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    const user = await User.findById(userId).select('wallet').lean();

    if (!user || !user.wallet) {
      return res.json({
        balance: 0,
        transactions: [],
        pagination: {
          currentPage: 1,
          totalPages: 0,
          totalTransactions: 0,
          hasMore: false
        }
      });
    }

    let transactions = user.wallet.transactions || [];

    // Filter by transaction type
    if (type && type !== 'all') {
      transactions = transactions.filter(t => t.type === type);
    }

    // Filter by date range
    if (startDate) {
      const start = new Date(startDate);
      transactions = transactions.filter(t => new Date(t.createdAt) >= start);
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // End of day
      transactions = transactions.filter(t => new Date(t.createdAt) <= end);
    }

    // Sort by date (most recent first)
    transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Calculate pagination
    const totalTransactions = transactions.length;
    const totalPages = Math.ceil(totalTransactions / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    // Paginate
    const paginatedTransactions = transactions.slice(startIndex, endIndex);

    res.json({
      balance: user.wallet.balance,
      transactions: paginatedTransactions,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalTransactions: totalTransactions,
        hasMore: page < totalPages,
        limit: limit
      }
    });

  } catch (error) {
    console.error('Get Wallet error:', error);
    res.status(500).json({ message: 'Failed to get wallet info' });
  }
}
/**
 * Add funds to wallet (for testing/admin purposes)
 */
export async function addWalletFunds(req, res, next) {
  try {
    const userId = req.user.id;
    const { amount, description } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    user.wallet.balance += amount;
    user.wallet.transactions.push({
      type: 'credit',
      amount,
      description: description || 'Funds added to wallet',
      createdAt: new Date()
    });

    await user.save();

    res.status(200).json({
      message: 'Funds added successfully',
      balance: user.wallet.balance
    });
  } catch (err) {
    next(err);
  }
}