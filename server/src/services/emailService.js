import nodemailer from 'nodemailer';
import fs from 'fs';
import { google } from 'googleapis';
import { 
  getPaymentReceiptTemplate,
  getVendorVisitorQrTemplate,
  getIndividualVisitorQrTemplate
} from './emailTemplates.js'; // added import

const OAuth2 = google.auth.OAuth2;

/**
 * Create Gmail API OAuth2 transporter for sending emails
 */
async function createTransporter() {
  const oauth2Client = new OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET,
    process.env.GMAIL_REDIRECT_URI || 'https://developers.google.com/oauthplayground'
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GMAIL_REFRESH_TOKEN
  });

  try {
    console.log('📧 Email service: checking env vars for Gmail OAuth');
    console.log('  GMAIL_USER set:', !!process.env.GMAIL_USER);
    console.log('  GMAIL_CLIENT_ID set:', !!process.env.GMAIL_CLIENT_ID);
    console.log('  GMAIL_CLIENT_SECRET set:', !!process.env.GMAIL_CLIENT_SECRET);
    console.log('  GMAIL_REFRESH_TOKEN set:', !!process.env.GMAIL_REFRESH_TOKEN);

    const accessTokenResponse = await oauth2Client.getAccessToken();
    // googleapis may return string or object; handle both
    const accessToken = (accessTokenResponse && typeof accessTokenResponse === 'object')
      ? (accessTokenResponse.token || accessTokenResponse.access_token)
      : accessTokenResponse;

    console.log('📧 Email service: obtained accessToken:', typeof accessToken === 'string' ? 'string (length ' + (accessToken || '').length + ')' : String(accessToken));

    if (!accessToken) {
      throw new Error('Failed to obtain OAuth2 access token for Gmail');
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.GMAIL_USER,
        clientId: process.env.GMAIL_CLIENT_ID,
        clientSecret: process.env.GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GMAIL_REFRESH_TOKEN,
        accessToken
      }
    });

    // verify transporter connectivity (will throw if invalid)
    try {
      await transporter.verify();
      console.log('📧 Email service: transporter verified OK');
    } catch (verifyErr) {
      console.error('❌ Email service: transporter.verify() failed:', verifyErr && verifyErr.message);
      // still return transporter so calling code can see failure when sending
    }

    return transporter;
  } catch (error) {
    console.error('❌ Error creating email transporter:', error && error.message);
    throw error;
  }
}

function sanitizeFilename(value, fallback = 'visitor') {
  const base = (typeof value === 'string' && value.trim().length > 0) ? value.trim() : fallback;
  const cleaned = base.replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned || fallback;
}

/**
 * Send verification email to student
 * @param {string} email - Student email address
 * @param {string} name - Student name
 * @param {string} verificationLink - Verification link
 */
export async function sendStudentVerificationEmail(email, name, verificationLink) {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: `"GUC Event Management" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'Verify Your Account - GUC Event Management',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              overflow: hidden;
              box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
            }
            .content {
              padding: 40px 30px;
            }
            .content p {
              margin: 15px 0;
              font-size: 16px;
            }
            .button-container {
              text-align: center;
              margin: 35px 0;
            }
            .verify-button {
              display: inline-block;
              padding: 15px 40px;
              background: #2563eb !important;
              background-color: #2563eb !important;
              color: #ffffff !important;
              text-decoration: none;
              border-radius: 8px;
              font-weight: bold;
              font-size: 16px;
              border: 2px solid #1d4ed8;
              box-shadow: 0 4px 6px rgba(37, 99, 235, 0.3);
            }
            .verify-button:hover {
              background: #1d4ed8 !important;
              background-color: #1d4ed8 !important;
            }
            .info-box {
              background: #f0f9ff;
              border-left: 4px solid #2563eb;
              padding: 15px;
              margin: 25px 0;
              border-radius: 4px;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px;
              text-align: center;
              font-size: 14px;
              color: #666;
            }
            .link-text {
              word-break: break-all;
              font-size: 12px;
              color: #666;
              margin-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to GUC Event Management</h1>
            </div>
            <div class="content">
              <p>Hello <strong>${name}</strong>,</p>
              
              <p>Thank you for registering with GUC Event Management System! To complete your registration and access all platform features, please verify your email address.</p>
              
              <div class="button-container">
                <a href="${verificationLink}" class="verify-button">
                  Verify Email Address
                </a>
              </div>
              
              <div class="info-box">
                <strong>⏰ Important:</strong> This verification link will expire in 24 hours. Please verify your account as soon as possible.
              </div>
              
              <p><strong>What happens after verification?</strong></p>
              <ul>
                <li>You'll be automatically redirected to the login page</li>
                <li>You can then log in with your credentials</li>
                <li>Access all campus events and activities</li>
                <li>Register for workshops, bazaars, and more!</li>
              </ul>
              
              <p>If you didn't create this account, please ignore this email.</p>
              
              <div class="link-text">
                <p>If the button doesn't work, copy and paste this link into your browser:</p>
                <p>${verificationLink}</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 German University in Cairo - Event Management System</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Student verification email sent:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending student verification email:', error);
    throw error;
  }
}

/**
 * Send role verification email (for staff/TA/professor)
 * @param {string} email - User email address
 * @param {string} name - User name
 * @param {string} verificationLink - Verification link
 * @param {string} role - Requested role
 */
export async function sendRoleVerificationEmail(email, name, verificationLink, role) {
  try {
    const transporter = await createTransporter();

    const roleNames = {
      staff: 'Staff',
      ta: 'Teaching Assistant',
      professor: 'Professor'
    };

    const mailOptions = {
      from: `"GUC Event Management" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `${roleNames[role]} Role Verification - GUC Event Management`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              overflow: hidden;
              box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #059669 0%, #047857 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
            }
            .content {
              padding: 40px 30px;
            }
            .content p {
              margin: 15px 0;
              font-size: 16px;
            }
            .button-container {
              text-align: center;
              margin: 35px 0;
            }
            .verify-button {
              display: inline-block;
              padding: 15px 40px;
              background: #059669 !important;
              background-color: #059669 !important;
              color: #ffffff !important;
              text-decoration: none;
              border-radius: 8px;
              font-weight: bold;
              font-size: 16px;
              border: 2px solid #047857;
              box-shadow: 0 4px 6px rgba(5, 150, 105, 0.3);
            }
            .verify-button:hover {
              background: #047857 !important;
              background-color: #047857 !important;
            }
            .info-box {
              background: #f0fdf4;
              border-left: 4px solid #059669;
              padding: 15px;
              margin: 25px 0;
              border-radius: 4px;
            }
            .role-badge {
              display: inline-block;
              background: #059669;
              color: white;
              padding: 5px 15px;
              border-radius: 20px;
              font-weight: bold;
              margin: 10px 0;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px;
              text-align: center;
              font-size: 14px;
              color: #666;
            }
            .link-text {
              word-break: break-all;
              font-size: 12px;
              color: #666;
              margin-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Role Verification Request</h1>
            </div>
            <div class="content">
              <p>Hello <strong>${name}</strong>,</p>
              
              <p>Your request for <span class="role-badge">${roleNames[role]}</span> role has been approved by the administrator.</p>
              
              <p>To activate your account with the ${roleNames[role]} role, please verify your email address by clicking the button below:</p>
              
              <div class="button-container">
                <a href="${verificationLink}" class="verify-button">
                  Verify ${roleNames[role]} Account
                </a>
              </div>
              
              <div class="info-box">
                <strong>⏰ Important:</strong> This verification link will expire in 24 hours. Please verify your account as soon as possible.
              </div>
              
              <p><strong>What happens after verification?</strong></p>
              <ul>
                <li>Your account will be verified and activated</li>
                <li>You'll be automatically redirected to the login page</li>
                <li>You can then log in with full ${roleNames[role]} privileges</li>
                <li>Access exclusive features for faculty members</li>
              </ul>
              
              <p>If you didn't request this role, please contact the administrator immediately.</p>
              
              <div class="link-text">
                <p>If the button doesn't work, copy and paste this link into your browser:</p>
                <p>${verificationLink}</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 German University in Cairo - Event Management System</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Role verification email sent:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending role verification email:', error);
    throw error;
  }
}

/**
 * Send warning email when a comment is deleted by admin/moderator
 * @param {string} email - User email address
 * @param {string} name - User name
 * @param {string} eventTitle - Event title
 * @param {string} commentText - The deleted comment text
 * @param {string} deletedBy - Name of admin who deleted it
 */
export async function sendCommentDeletionWarning(email, name, eventTitle, commentText, deletedBy = 'Administrator') {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: `"Event Loop" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: '⚠️ Comment Removed - Community Guidelines Notice',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              overflow: hidden;
              box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 10px;
            }
            .warning-icon {
              font-size: 32px;
            }
            .content {
              padding: 40px 30px;
            }
            .content p {
              margin: 15px 0;
              font-size: 16px;
            }
            .warning-box {
              background: #fef2f2;
              border-left: 4px solid #dc2626;
              padding: 20px;
              margin: 25px 0;
              border-radius: 4px;
            }
            .warning-box h3 {
              margin: 0 0 10px 0;
              color: #dc2626;
              font-size: 18px;
            }
            .comment-box {
              background: #f8f9fa;
              border: 1px solid #dee2e6;
              padding: 15px;
              margin: 20px 0;
              border-radius: 6px;
              font-style: italic;
              color: #495057;
            }
            .event-info {
              background: #f0f9ff;
              border-left: 4px solid #2563eb;
              padding: 15px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .guidelines-list {
              background: #f9fafb;
              padding: 20px;
              margin: 25px 0;
              border-radius: 6px;
              border: 1px solid #e5e7eb;
            }
            .guidelines-list h3 {
              margin: 0 0 15px 0;
              color: #374151;
            }
            .guidelines-list ul {
              margin: 0;
              padding-left: 20px;
            }
            .guidelines-list li {
              margin: 8px 0;
              color: #4b5563;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px;
              text-align: center;
              font-size: 14px;
              color: #666;
            }
            .consequences {
              background: #fff7ed;
              border-left: 4px solid #ea580c;
              padding: 15px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .consequences strong {
              color: #ea580c;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>
                <span class="warning-icon">⚠️</span>
                Comment Removed
              </h1>
            </div>
            
            <div class="content">
              <p>Hello <strong>${name}</strong>,</p>
              
              <div class="warning-box">
                <h3>Your comment has been removed</h3>
                <p style="margin: 5px 0;">One of your comments was removed by ${deletedBy} for violating our community guidelines.</p>
              </div>

              <div class="event-info">
                <p style="margin: 5px 0;"><strong>Event:</strong> ${eventTitle}</p>
              </div>

              <p><strong>Removed Comment:</strong></p>
              <div class="comment-box">
                "${commentText}"
              </div>

              <div class="guidelines-list">
                <h3>📋 Community Guidelines Reminder</h3>
                <ul>
                  <li>Be respectful and courteous to others</li>
                  <li>No hate speech, harassment, or discriminatory language</li>
                  <li>No spam, advertising, or irrelevant content</li>
                  <li>Keep comments relevant to the event</li>
                  <li>No profanity or inappropriate content</li>
                  <li>Respect others' opinions and perspectives</li>
                </ul>
              </div>

              <div class="consequences">
                <p><strong>⚠️ Please Note:</strong> Repeated violations of our community guidelines may result in:</p>
                <ul style="margin: 10px 0;">
                  <li>Temporary comment restrictions</li>
                  <li>Loss of event participation privileges</li>
                  <li>Account suspension or termination</li>
                </ul>
              </div>

              <p>We appreciate your cooperation in maintaining a positive and respectful community for all users. If you believe this was removed in error, please contact our support team.</p>

              <p style="margin-top: 30px;">Thank you for your understanding.</p>
              
              <p style="margin-top: 5px;">
                <strong>The Event Loop Team</strong>
              </p>
            </div>
            
            <div class="footer">
              <p>This is an automated message from Event Loop.</p>
              <p>If you have questions about this removal, please contact us.</p>
              <p style="margin-top: 15px; font-size: 12px; color: #999;">
                © 2025 Event Loop. All rights reserved.
              </p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Comment deletion warning email sent:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending comment deletion warning email:', error);
    throw error;
  }
}

/**
 * Send payment receipt to vendor
 * @param {string} vendorEmail - Vendor email address
 * @param {string} vendorName - Vendor name
 * @param {Object} paymentDetails - Payment details object
 */
export async function sendPaymentReceipt(vendorEmail, vendorName, paymentDetails) {
  try {
    console.log('📧 sendPaymentReceipt called for:', vendorEmail);
    console.log('  vendorName:', vendorName);
    console.log('  paymentDetails keys:', Object.keys(paymentDetails || {}));

    const transporter = await createTransporter();

    // Ensure paymentDetails has required fields for template
    const detailsForTemplate = {
      vendorName: vendorName || 'Valued Vendor',
      applicationType: paymentDetails.applicationType || 'bazaar',
      eventName: paymentDetails.eventName || '',
      boothSize: paymentDetails.boothSize || '',
      amount: paymentDetails.amount || 0,
      paidAt: paymentDetails.paidAt || (new Date()).toISOString(),
      receiptNumber: paymentDetails.receiptNumber || paymentDetails.receiptId || `REC-${Date.now()}`,
      location: paymentDetails.location || '',
      paymentMethod: paymentDetails.paymentMethod || 'Simulated Payment',
      duration: paymentDetails.duration || ''
    };

    console.log('📧 Building email HTML with details:', {
      receiptNumber: detailsForTemplate.receiptNumber,
      paidAt: detailsForTemplate.paidAt,
      amount: detailsForTemplate.amount
    });

    const htmlContent = getPaymentReceiptTemplate(detailsForTemplate.vendorName, detailsForTemplate);

    const mailOptions = {
      from: `"Event Loop" <${process.env.GMAIL_USER}>`,
      to: vendorEmail,
      subject: `Payment Receipt - ${detailsForTemplate.applicationType === 'bazaar' ? 'Bazaar' : 'Platform'} Booth Application`,
      html: htmlContent,
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log('✅ Payment receipt sent:', info?.messageId || info);
      return { success: true, messageId: info?.messageId || null };
    } catch (sendErr) {
      console.error('❌ Error sending payment receipt:', sendErr && sendErr.message);
      // include full error when possible
      console.error('Full send error:', sendErr);
      throw sendErr;
    }
  } catch (error) {
    console.error('❌ Error in sendPaymentReceipt:', error && error.message);
    throw error;
  }
}

/**
 * Send workshop attendance certificate to attendee
 * @param {string} email - Attendee email address
 * @param {string} attendeeName - Full name of the attendee
 * @param {string} workshopTitle - Title of the workshop
 * @param {string} certificateHTML - Pre-generated HTML certificate
 */
export async function sendWorkshopCertificate(email, attendeeName, workshopTitle, certificateHTML) {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: `"GUC Event Management" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `Certificate of Attendance - ${workshopTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              max-width: 600px;
              margin: 20px auto;
              background: white;
              border-radius: 10px;
              overflow: hidden;
              box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #14a800 0%, #108a00 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 28px;
            }
            .content {
              padding: 40px 30px;
            }
            .content p {
              margin: 15px 0;
              font-size: 16px;
            }
            .workshop-info {
              background: #f0fdf4;
              border-left: 4px solid #14a800;
              padding: 20px;
              margin: 25px 0;
              border-radius: 4px;
            }
            .workshop-info h3 {
              margin: 0 0 10px 0;
              color: #14a800;
              font-size: 18px;
            }
            .certificate-note {
              background: #eff6ff;
              border-left: 4px solid #3b82f6;
              padding: 15px;
              margin: 25px 0;
              border-radius: 4px;
              font-size: 14px;
            }
            .footer {
              background: #f8f9fa;
              padding: 20px;
              text-align: center;
              font-size: 14px;
              color: #666;
            }
            .icon {
              font-size: 48px;
              margin-bottom: 10px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="icon">🎓</div>
              <h1>Certificate of Attendance</h1>
            </div>
            <div class="content">
              <p>Dear <strong>${attendeeName}</strong>,</p>
              
              <p>Congratulations on successfully completing the workshop!</p>
              
              <div class="workshop-info">
                <h3>Workshop Attended</h3>
                <p style="margin: 5px 0; font-size: 18px; font-weight: 600;">${workshopTitle}</p>
              </div>
              
              <p>Please find your Certificate of Attendance attached to this email. This certificate acknowledges your participation and completion of the workshop.</p>
              
              <div class="certificate-note">
                <strong>📄 About Your Certificate:</strong><br/>
                <ul style="margin: 10px 0 0 20px; padding: 0;">
                  <li>The certificate is provided as an HTML file that can be opened in any web browser</li>
                  <li>You can print or save it as a PDF from your browser (File → Print → Save as PDF)</li>
                  <li>Each certificate includes a unique verification code</li>
                </ul>
              </div>
              
              <p>Thank you for your active participation and dedication throughout the workshop. We hope the knowledge and skills gained will benefit you in your academic and professional journey.</p>
              
              <p>If you have any questions or need assistance, please don't hesitate to contact us.</p>
              
              <p style="margin-top: 30px;">
                Best regards,<br/>
                <strong>GUC Events Office</strong><br/>
                Event Loop - Campus Events Management
              </p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Event Loop - German University in Cairo</p>
              <p style="font-size: 12px; color: #999; margin-top: 10px;">
                This is an automated message. Please do not reply to this email.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
      attachments: [
        {
          filename: `Certificate_${workshopTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${attendeeName.replace(/[^a-zA-Z0-9]/g, '_')}.html`,
          content: certificateHTML,
          contentType: 'text/html'
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Certificate email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Error sending certificate email to ${email}:`, error);
    throw error;
  }
}

/**
 * Send generated visitor QR codes to vendor via email.
 * @param {Object} params
 * @param {string} params.vendorEmail - Vendor's email address.
 * @param {string} params.vendorName - Vendor name for greeting.
 * @param {Object} params.eventInfo - Event metadata (title, date, location).
 * @param {Array<Object>} params.attendees - List of attendees with qrFilePath, name, idNumber.
 */
export async function sendVendorVisitorQrEmail({ vendorEmail, vendorName, eventInfo, attendees, transporter: injectedTransporter }) {
  try {
    if (!Array.isArray(attendees) || attendees.length === 0) {
      throw new Error('No attendees provided to send QR codes');
    }

    const transporter = injectedTransporter || await createTransporter();

    // Use unique base for this email to avoid CID conflicts
    const emailUniqueId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    
    const attendeesWithCid = attendees.map((attendee, index) => {
      const cid = `vendor_qr_${emailUniqueId}_${index}`;
      return { ...attendee, cid };
    });

    const attachments = attendeesWithCid.map(({ qrFilePath, cid, name }) => {
      const safeName = sanitizeFilename(name);
      const fileExists = fs.existsSync(qrFilePath);
      console.log(`📎 Vendor email attachment: ${name} -> CID: ${cid}, Path: ${qrFilePath}, Exists: ${fileExists}`);
      if (!fileExists) {
        console.error(`❌ QR file does not exist: ${qrFilePath}`);
      }
      return {
        filename: `${safeName}_qr.png`,
        path: qrFilePath,
        cid
      };
    });

    const htmlContent = getVendorVisitorQrTemplate(
      vendorName || 'Valued Vendor',
      eventInfo || {},
      attendeesWithCid
    );

    const mailOptions = {
      from: `"Event Loop" <${process.env.GMAIL_USER}>`,
      to: vendorEmail,
      subject: `${eventInfo?.title ? eventInfo.title + ' - ' : ''}Visitor QR Codes`,
      html: htmlContent,
      attachments
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Vendor visitor QR email sent:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending vendor visitor QR email:', error);
    throw error;
  }
}

export async function sendVendorAndAttendeeQrEmails({ vendorEmail, vendorName, eventInfo, attendees }) {
  if (!vendorEmail) {
    throw new Error('Vendor email is required to send QR codes');
  }
  if (!Array.isArray(attendees) || attendees.length === 0) {
    throw new Error('No attendees provided to send QR codes');
  }

  const transporter = await createTransporter();

  const vendorResult = await sendVendorVisitorQrEmail({
    vendorEmail,
    vendorName,
    eventInfo,
    attendees,
    transporter
  });

  const attendeeResults = [];

  for (const attendee of attendees) {
    const name = attendee?.name || 'Visitor';
    const email = typeof attendee?.email === 'string' ? attendee.email.trim() : '';
    
    console.log(`📧 Processing attendee email: ${name} (${email}), QR path: ${attendee.qrFilePath}`);
    
    // Check if QR file exists
    if (!fs.existsSync(attendee.qrFilePath)) {
      console.error(`❌ QR file does not exist for attendee ${name}: ${attendee.qrFilePath}`);
    }
    
    if (!email) {
      attendeeResults.push({
        name,
        email: null,
        success: false,
        skipped: true,
        reason: 'missing-email'
      });
      continue;
    }

    try {
      // Use a completely unique CID for each attendee email to avoid any caching issues
      const uniqueId = `${Date.now()}_${Math.random().toString(36).slice(2, 12)}_${Math.random().toString(36).slice(2, 8)}`;
      const cid = `attendee_qr_${uniqueId}`;
      const htmlContent = getIndividualVisitorQrTemplate(name, vendorName, eventInfo, cid);
      const mailOptions = {
        from: `"Event Loop" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: `${eventInfo?.title ? eventInfo.title + ' - ' : ''}Your Visitor QR Code`,
        html: htmlContent,
        attachments: [
          {
            filename: `${sanitizeFilename(name)}_qr.png`,
            path: attendee.qrFilePath,
            cid
          }
        ]
      };

      const info = await transporter.sendMail(mailOptions);
      attendeeResults.push({
        name,
        email,
        success: true,
        messageId: info?.messageId || null
      });
    } catch (error) {
      console.error('❌ Error sending attendee QR email:', email, error);
      attendeeResults.push({
        name,
        email,
        success: false,
        skipped: false,
        error: error?.message || 'Failed to send attendee email'
      });
    }
  }

  return {
    vendor: vendorResult,
    attendeeResults
  };
}