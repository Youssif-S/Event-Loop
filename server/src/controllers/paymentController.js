import { User } from '../models/User.js';
import { sendEmail } from '../utils/emailService.js';

/**
 * Process wallet payment
 * @param {String} userEmail - User's email
 * @param {Number} amount - Amount to charge
 * @param {String} description - Payment description
 * @param {String} eventId - Related event ID (optional)
 * @param {Object} session - Mongoose session for transactions
 * @returns {Object} { success: boolean, user: User, message: string }
 */
export async function processWalletPayment(userEmail, amount, description, eventId = null, session = null) {
  try {
    const query = User.findOne({ email: userEmail.toLowerCase() });
    const user = session ? await query.session(session) : await query;
    
    if (!user) {
      return {
        success: false,
        message: 'User account not found',
        statusCode: 404
      };
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    // Check sufficient balance
    if (user.wallet.balance < amount) {
      return {
        success: false,
        message: 'Insufficient wallet balance',
        required: amount,
        available: user.wallet.balance,
        statusCode: 400
      };
    }

    // Deduct from wallet
    user.wallet.balance -= amount;
    user.wallet.transactions.push({
      type: 'deduction',
      amount,
      description,
      eventId,
      createdAt: new Date()
    });

    await user.save({ session });

    return {
      success: true,
      user,
      message: 'Payment processed successfully'
    };

  } catch (error) {
    console.error('Wallet payment error:', error);
    return {
      success: false,
      message: 'Payment processing failed',
      error: error.message,
      statusCode: 500
    };
  }
}

/**
 * Process wallet refund
 * @param {String} userEmail - User's email
 * @param {Number} amount - Amount to refund
 * @param {String} description - Refund description
 * @param {String} eventId - Related event ID (optional)
 * @param {Object} session - Mongoose session for transactions
 * @returns {Object} { success: boolean, user: User, message: string }
 */
export async function processWalletRefund(userEmail, amount, description, eventId = null, session = null) {
  try {
    const query = User.findOne({ email: userEmail.toLowerCase() });
    const user = session ? await query.session(session) : await query;
    
    if (!user) {
      return {
        success: false,
        message: 'User account not found',
        statusCode: 404
      };
    }

    // Initialize wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = { balance: 0, transactions: [] };
    }

    // Add refund to wallet
    user.wallet.balance += amount;
    user.wallet.transactions.push({
      type: 'refund',
      amount,
      description,
      eventId,
      createdAt: new Date()
    });

    await user.save({ session });

    return {
      success: true,
      user,
      message: 'Refund processed successfully'
    };

  } catch (error) {
    console.error('Wallet refund error:', error);
    return {
      success: false,
      message: 'Refund processing failed',
      error: error.message,
      statusCode: 500
    };
  }
}

/**
 * Send payment receipt email
 * @param {String} email - Recipient email
 * @param {Object} paymentDetails - Payment information
 */
export async function sendPaymentReceipt(email, paymentDetails) {
  const {
    registrationId,
    registrationName,
    eventTitle,
    eventType,
    eventLocation,
    eventStartAt,
    amount,
    paymentDate,
    paymentMethod = 'Wallet'
  } = paymentDetails;

  const receiptHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .receipt-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .receipt-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
        .receipt-row:last-child { border-bottom: none; font-weight: bold; font-size: 1.2em; }
        .label { color: #666; }
        .value { color: #333; font-weight: 600; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; }
        .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Payment Receipt</h1>
          <p>Thank you for your registration!</p>
        </div>
        <div class="content">
          <h2>Registration Confirmed</h2>
          <p>Dear ${registrationName},</p>
          <p>Your payment has been successfully processed for the following event:</p>
          
          <div class="receipt-box">
            <h3 style="margin-top: 0; color: #667eea;">Event Details</h3>
            <div class="receipt-row">
              <span class="label">Event Name:</span>
              <span class="value">${eventTitle}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Event Type:</span>
              <span class="value">${eventType.charAt(0).toUpperCase() + eventType.slice(1)}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Location:</span>
              <span class="value">${eventLocation || 'TBA'}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Start Date:</span>
              <span class="value">${new Date(eventStartAt).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</span>
            </div>
          </div>

          <div class="receipt-box">
            <h3 style="margin-top: 0; color: #667eea;">Payment Details</h3>
            <div class="receipt-row">
              <span class="label">Registration ID:</span>
              <span class="value">#${registrationId.toString().slice(-8).toUpperCase()}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Payment Method:</span>
              <span class="value">${paymentMethod}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Payment Date:</span>
              <span class="value">${new Date(paymentDate).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Amount Paid:</span>
              <span class="value" style="color: #667eea;">${amount.toFixed(2)} EGP</span>
            </div>
          </div>

          <p><strong>Important Information:</strong></p>
          <ul>
            <li>You can cancel your registration up to 2 weeks before the event for a full refund</li>
            <li>The refund will be credited back to your wallet</li>
            <li>Please arrive 15 minutes before the event start time</li>
          </ul>

          <div style="text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5000'}/dashboard" class="button">View My Registrations</a>
          </div>
        </div>
        <div class="footer">
          <p>This is an automated receipt. Please keep it for your records.</p>
          <p>Questions? Contact us at support@eventloop.guc.edu.eg</p>
          <p>&copy; ${new Date().getFullYear()} Event Loop - GUC Campus Events</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: email,
      subject: `Payment Receipt - ${eventTitle}`,
      html: receiptHtml
    });
    console.log(`Receipt sent to ${email}`);
    return { success: true };
  } catch (error) {
    console.error('Failed to send receipt email:', error);
    return { success: false, error: error.message };
  }
}