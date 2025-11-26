import Stripe from 'stripe';
import { User } from '../models/User.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Create a Stripe Payment Intent for wallet top-up
 */
export async function createTopUpIntent(req, res) {
  try {
    const { amount } = req.body; // Amount in EGP
    const userId = req.user?.id;
    const userEmail = req.user?.email;

    if (!userId || !userEmail) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Validate amount
    if (!amount || amount < 10) {
      return res.status(400).json({ message: 'Minimum top-up amount is 10 EGP' });
    }

    if (amount > 10000) {
      return res.status(400).json({ message: 'Maximum top-up amount is 10,000 EGP' });
    }

    // Create Payment Intent
    // Stripe amounts are in cents, so multiply by 100
    const amountInCents = Math.round(amount * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'egp', // Egyptian Pound
      metadata: {
        userId: userId,
        userEmail: userEmail,
        purpose: 'wallet_topup'
      },
      description: `Wallet Top-Up: ${amount} EGP`,
      receipt_email: userEmail
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      amount: amount
    });

  } catch (error) {
    console.error('Create Top-Up Intent error:', error);
    res.status(500).json({ message: 'Failed to create payment intent', error: error.message });
  }
}

/**
 * Confirm wallet top-up and add funds
 */
export async function confirmTopUp(req, res) {
  try {
    const { paymentIntentId, amount } = req.body;
    const userId = req.user?.id;
    const userEmail = req.user?.email;

    if (!userId || !userEmail) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!paymentIntentId || !amount) {
      return res.status(400).json({ message: 'Payment intent ID and amount are required' });
    }

    // Verify payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ 
        message: `Payment not completed. Status: ${paymentIntent.status}` 
      });
    }

    // Verify metadata matches
    if (paymentIntent.metadata.userId !== userId) {
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    // Get user and update wallet
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    // Add funds to wallet
    user.wallet.balance += amount;
    user.wallet.transactions.push({
      type: 'topup',
      amount: amount,
      description: `Wallet top-up via card`,
      paymentIntentId: paymentIntentId,
      createdAt: new Date()
    });

    await user.save();

    res.json({
      message: `Successfully added ${amount} EGP to your wallet!`,
      newBalance: user.wallet.balance
    });

  } catch (error) {
    console.error('Confirm Top-Up error:', error);
    res.status(500).json({ message: 'Failed to confirm top-up', error: error.message });
  }
}

/**
 * Get wallet balance and transaction history
 */
export async function getWalletInfo(req, res) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const user = await User.findById(userId).select('wallet').lean();

    if (!user || !user.wallet) {
      return res.json({
        balance: 0,
        transactions: []
      });
    }

    // Sort transactions by date (most recent first)
    const sortedTransactions = user.wallet.transactions.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.json({
      balance: user.wallet.balance,
      transactions: sortedTransactions
    });

  } catch (error) {
    console.error('Get Wallet Info error:', error);
    res.status(500).json({ message: 'Failed to get wallet info' });
  }
}