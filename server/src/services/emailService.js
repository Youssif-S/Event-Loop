import nodemailer from 'nodemailer';
import { google } from 'googleapis';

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
    const accessToken = await oauth2Client.getAccessToken();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.GMAIL_USER,
        clientId: process.env.GMAIL_CLIENT_ID,
        clientSecret: process.env.GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GMAIL_REFRESH_TOKEN,
        accessToken: accessToken.token
      }
    });

    return transporter;
  } catch (error) {
    console.error('Error creating email transporter:', error);
    throw error;
  }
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
