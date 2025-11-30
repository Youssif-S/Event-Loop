/**
 * ALTERNATIVE: Simple email service using Gmail App Password
 * Use this if OAuth2 keeps failing
 */

import nodemailer from 'nodemailer';

/**
 * Create simple Gmail transporter with App Password
 */
async function createSimpleTransporter() {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD // App Password from Google Account
    }
  });

  try {
    await transporter.verify();
    console.log('📧 Simple email service: transporter verified OK');
    return transporter;
  } catch (error) {
    console.error('❌ Error creating simple email transporter:', error);
    throw error;
  }
}

/**
 * Send workshop certificate using simple auth
 */
export async function sendWorkshopCertificateSimple(email, attendeeName, workshopTitle, certificateHTML) {
  try {
    const transporter = await createSimpleTransporter();

    const mailOptions = {
      from: `"GUC Event Management" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `Certificate of Attendance - ${workshopTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>🎓 Certificate of Attendance</h2>
          <p>Dear <strong>${attendeeName}</strong>,</p>
          <p>Congratulations on successfully completing the workshop!</p>
          <h3>Workshop: ${workshopTitle}</h3>
          <p>Please find your certificate attached.</p>
          <p><strong>How to save as PDF:</strong></p>
          <ul>
            <li>Open the attached HTML file in a browser</li>
            <li>Press Ctrl+P (Cmd+P on Mac)</li>
            <li>Select "Save as PDF"</li>
          </ul>
          <p>Best regards,<br/>GUC Events Office</p>
        </div>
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
    console.error(`❌ Error sending certificate email:`, error);
    throw error;
  }
}
