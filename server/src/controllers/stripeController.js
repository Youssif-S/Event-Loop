import Stripe from 'stripe';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { BazaarApplication } from '../models/BazaarApplication.js';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';
import { queueVendorReceipt } from '../services/paymentReceiptService.js';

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

/**
 * Create a Stripe Payment Intent for vendor payment (booth applications)
 */
export async function createVendorPaymentIntent(req, res) {
  try {
    const { applicationId, applicationType, amount } = req.body;
    const userId = req.user?.id;
    const userEmail = req.user?.email;

    console.log('📥 Create vendor payment intent request:', { applicationId, applicationType, amount, userId });

    if (!userId || !userEmail) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!applicationId || !applicationType || !amount) {
      return res.status(400).json({ message: 'applicationId, applicationType, and amount are required' });
    }

    if (applicationType !== 'bazaar' && applicationType !== 'platform') {
      return res.status(400).json({ message: 'Invalid applicationType. Must be "bazaar" or "platform"' });
    }

    // Verify the application exists and belongs to the user
    const ApplicationModel = applicationType === 'bazaar' ? BazaarApplication : PlatformBoothApplication;
    let query = ApplicationModel.findById(applicationId)
      .populate('vendorId', 'email companyName name');
    
    if (applicationType === 'bazaar') {
      query = query.populate('bazaarId', 'title');
    }
    
    const application = await query;

    console.log('📋 Application found:', {
      id: application?._id,
      vendorId: application?.vendorId,
      status: application?.status,
      paymentStatus: application?.paymentStatus
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check authorization - vendorId could be populated object or just ID
    const applicationVendorId = application.vendorId?._id || application.vendorId;
    if (String(applicationVendorId) !== String(userId)) {
      console.log('❌ Authorization failed:', { applicationVendorId: String(applicationVendorId), userId: String(userId) });
      return res.status(403).json({ message: 'Not authorized to pay for this application' });
    }

    if (application.status !== 'approved') {
      return res.status(400).json({ message: 'Application is not approved for payment' });
    }

    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    // Create Payment Intent
    // Stripe amounts are in cents, so multiply by 100
    const amountInCents = Math.round(amount * 100);
    const eventName = applicationType === 'bazaar' 
      ? (application.bazaarId?.title || 'Bazaar Booth') 
      : 'Platform Booth';

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'egp', // Egyptian Pound
      metadata: {
        userId: userId,
        userEmail: userEmail,
        applicationId: applicationId,
        applicationType: applicationType,
        purpose: 'vendor_payment'
      },
      description: `${eventName} Payment: ${amount} EGP`,
      receipt_email: userEmail
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      amount: amount,
      applicationId: applicationId
    });

  } catch (error) {
    console.error('Create Vendor Payment Intent error:', error);
    res.status(500).json({ message: 'Failed to create payment intent', error: error.message });
  }
}

/**
 * Confirm vendor payment and update application status
 */
export async function confirmVendorPayment(req, res) {
  try {
    const { paymentIntentId, applicationId, applicationType, amount } = req.body;
    const userId = req.user?.id;
    const userEmail = req.user?.email;

    if (!userId || !userEmail) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!paymentIntentId || !applicationId || !applicationType || !amount) {
      return res.status(400).json({ 
        message: 'paymentIntentId, applicationId, applicationType, and amount are required' 
      });
    }

    // Verify payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ 
        message: `Payment not completed. Status: ${paymentIntent.status}` 
      });
    }

    // Verify metadata matches
    if (paymentIntent.metadata.userId !== userId || 
        paymentIntent.metadata.applicationId !== applicationId) {
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    // Get and update the application
    const ApplicationModel = applicationType === 'bazaar' ? BazaarApplication : PlatformBoothApplication;
    const application = await ApplicationModel.findById(applicationId)
      .populate('vendorId', 'email companyName name firstName lastName')
      .populate(applicationType === 'bazaar' ? 'bazaarId' : 'location', 'title location area');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already recorded' });
    }

    // Capture exact payment time
    const paidAt = new Date();

    // Mark as paid
    application.paymentStatus = 'paid';
    application.paymentAmount = amount;
    application.paidAt = paidAt;
    await application.save();

    console.log('✅ Application marked as paid via Stripe:', {
      applicationId: application._id,
      paymentAmount: application.paymentAmount,
      paidAt: application.paidAt,
      stripePaymentIntent: paymentIntentId
    });

    // Generate receipt number
    const receiptNumber = `REC-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    console.log('🎫 Generated receipt number:', receiptNumber);

    // Schedule receipt email
    const vendorEmail = application.vendorId?.email;
    const vendorName = application.vendorId?.companyName || application.vendorId?.name || application.vendorId?.firstName || 'Valued Vendor';
    let receiptStatus = 'skipped';
    let receiptRecordId = null;

    if (vendorEmail) {
      try {
        const paymentDetails = {
          applicationType: applicationType,
          eventName: applicationType === 'bazaar'
            ? (application.bazaarId?.title || 'Bazaar Event')
            : 'Platform Booth',
          boothSize: application.boothSize,
          amount: application.paymentAmount,
          paidAt: paidAt.toISOString(),
          receiptNumber,
          location: applicationType === 'bazaar' ? application.bazaarId?.location : application.location?.area,
          paymentMethod: 'Stripe Card Payment',
          stripePaymentId: paymentIntentId,
          duration: application.duration
        };

        const queueResult = await queueVendorReceipt({
          receiptNumber,
          applicationId: application._id,
          applicationType: applicationType,
          vendorId: application.vendorId?._id || application.vendorId,
          vendorEmail,
          vendorName,
          amount: application.paymentAmount,
          currency: 'EGP',
          paymentMethod: 'Stripe Card Payment',
          paidAt,
          paymentDetails,
          metadata: {
            stripePaymentIntentId: paymentIntentId,
            applicationSnapshot: {
              boothSize: application.boothSize,
              duration: application.duration,
              eventName: paymentDetails.eventName,
              location: paymentDetails.location
            }
          }
        });

        receiptStatus = queueResult?.receipt?.status || 'pending';
        receiptRecordId = queueResult?.receipt?._id;
      } catch (emailQueueError) {
        console.error('❌ Failed to queue payment receipt email:', emailQueueError);
        receiptStatus = 'failed';
      }
    }

    res.json({
      success: true,
      message: 'Payment successful',
      receiptId: receiptNumber,
      receiptEmailStatus: receiptStatus,
      receiptRecordId: receiptRecordId,
      application: {
        _id: application._id,
        paymentStatus: application.paymentStatus,
        paymentAmount: application.paymentAmount,
        paidAt: application.paidAt
      }
    });

  } catch (error) {
    console.error('Confirm Vendor Payment error:', error);
    res.status(500).json({ message: 'Failed to confirm payment', error: error.message });
  }
}