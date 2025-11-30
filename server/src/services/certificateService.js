/**
 * Certificate Service - Generates HTML-based certificates for workshop attendance
 */

/**
 * Generate an HTML certificate for a workshop attendee
 * @param {Object} params - Certificate parameters
 * @param {string} params.attendeeName - Full name of the attendee
 * @param {string} params.workshopTitle - Title of the workshop
 * @param {Date} params.startDate - Workshop start date
 * @param {Date} params.endDate - Workshop end date (optional)
 * @param {string} params.location - Workshop location
 * @param {Array<string>} params.professors - List of professors
 * @param {string} params.facultyResponsible - Faculty responsible
 * @returns {string} HTML certificate
 */
export function generateCertificateHTML({ 
  attendeeName, 
  workshopTitle, 
  startDate, 
  endDate, 
  location, 
  professors = [], 
  facultyResponsible 
}) {
  // Format dates
  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const startDateFormatted = formatDate(startDate);
  const endDateFormatted = endDate ? formatDate(endDate) : startDateFormatted;
  
  const dateRange = endDate && startDate !== endDate 
    ? `${startDateFormatted} - ${endDateFormatted}`
    : startDateFormatted;

  const professorsText = professors && professors.length > 0
    ? professors.join(', ')
    : 'Workshop Instructor';

  const currentDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Certificate of Attendance - ${escapeHtml(workshopTitle)}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Georgia', 'Times New Roman', serif;
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 40px 20px;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .certificate-container {
      background: white;
      max-width: 1000px;
      width: 100%;
      padding: 60px 80px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
      border: 20px solid #fff;
      outline: 3px solid #14a800;
      outline-offset: -40px;
      position: relative;
    }
    
    /* Decorative corners */
    .certificate-container::before,
    .certificate-container::after {
      content: '';
      position: absolute;
      width: 100px;
      height: 100px;
      border: 3px solid #14a800;
    }
    
    .certificate-container::before {
      top: 30px;
      left: 30px;
      border-right: none;
      border-bottom: none;
    }
    
    .certificate-container::after {
      bottom: 30px;
      right: 30px;
      border-left: none;
      border-top: none;
    }
    
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #14a800;
    }
    
    .logo {
      font-size: 48px;
      font-weight: bold;
      color: #14a800;
      margin-bottom: 10px;
      font-family: 'Arial', sans-serif;
      letter-spacing: 2px;
    }
    
    .university {
      font-size: 24px;
      color: #333;
      font-weight: 600;
      margin-bottom: 5px;
    }
    
    .subtitle {
      font-size: 16px;
      color: #666;
      font-style: italic;
    }
    
    .certificate-title {
      text-align: center;
      font-size: 42px;
      color: #2c3e50;
      margin: 40px 0 30px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 3px;
    }
    
    .content {
      text-align: center;
      line-height: 2;
      font-size: 18px;
      color: #34495e;
      margin: 40px 0;
    }
    
    .recipient-name {
      font-size: 36px;
      font-weight: bold;
      color: #14a800;
      margin: 30px 0;
      font-family: 'Georgia', serif;
      text-decoration: underline;
      text-decoration-color: #14a800;
      text-decoration-thickness: 2px;
      text-underline-offset: 8px;
    }
    
    .workshop-title {
      font-size: 28px;
      font-weight: bold;
      color: #2c3e50;
      margin: 25px 0;
      font-style: italic;
    }
    
    .details {
      margin: 30px 0;
      font-size: 16px;
      color: #555;
      line-height: 1.8;
    }
    
    .details-item {
      margin: 10px 0;
    }
    
    .label {
      font-weight: bold;
      color: #14a800;
    }
    
    .signatures {
      display: flex;
      justify-content: space-around;
      margin-top: 80px;
      padding-top: 40px;
    }
    
    .signature-block {
      text-align: center;
      flex: 1;
      margin: 0 20px;
    }
    
    .signature-line {
      border-top: 2px solid #333;
      width: 200px;
      margin: 0 auto 10px;
      padding-top: 50px;
    }
    
    .signature-title {
      font-size: 14px;
      color: #666;
      font-weight: 600;
    }
    
    .signature-name {
      font-size: 16px;
      color: #333;
      font-weight: bold;
      margin-top: 5px;
    }
    
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      font-size: 12px;
      color: #999;
    }
    
    .seal {
      position: absolute;
      bottom: 80px;
      right: 100px;
      width: 120px;
      height: 120px;
      border: 4px solid #14a800;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: white;
      font-size: 12px;
      font-weight: bold;
      color: #14a800;
      text-align: center;
      line-height: 1.3;
      padding: 10px;
    }
    
    @media print {
      body {
        background: white;
        padding: 0;
      }
      
      .certificate-container {
        box-shadow: none;
        page-break-inside: avoid;
      }
    }
    
    @media (max-width: 768px) {
      .certificate-container {
        padding: 40px 30px;
      }
      
      .certificate-title {
        font-size: 32px;
      }
      
      .recipient-name {
        font-size: 28px;
      }
      
      .workshop-title {
        font-size: 22px;
      }
      
      .signatures {
        flex-direction: column;
        gap: 40px;
      }
      
      .seal {
        position: static;
        margin: 40px auto 0;
      }
    }
  </style>
</head>
<body>
  <div class="certificate-container">
    <div class="header">
      <div class="logo">EVENT LOOP</div>
      <div class="university">German University in Cairo</div>
      <div class="subtitle">Office of Campus Events & Activities</div>
    </div>
    
    <div class="certificate-title">
      Certificate of Attendance
    </div>
    
    <div class="content">
      <p>This is to certify that</p>
      
      <div class="recipient-name">
        ${escapeHtml(attendeeName)}
      </div>
      
      <p>has successfully attended the workshop</p>
      
      <div class="workshop-title">
        "${escapeHtml(workshopTitle)}"
      </div>
      
      <div class="details">
        <div class="details-item">
          <span class="label">Date:</span> ${escapeHtml(dateRange)}
        </div>
        ${location ? `
        <div class="details-item">
          <span class="label">Location:</span> ${escapeHtml(location)}
        </div>
        ` : ''}
        ${facultyResponsible ? `
        <div class="details-item">
          <span class="label">Faculty:</span> ${escapeHtml(facultyResponsible)}
        </div>
        ` : ''}
        <div class="details-item">
          <span class="label">Instructor(s):</span> ${escapeHtml(professorsText)}
        </div>
      </div>
      
      <p style="margin-top: 30px; font-size: 16px; color: #666;">
        We commend the dedication and active participation demonstrated throughout this workshop.
      </p>
    </div>
    
    <div class="signatures">
      <div class="signature-block">
        <div class="signature-line"></div>
        <div class="signature-title">Workshop Coordinator</div>
        <div class="signature-name">${escapeHtml(professorsText)}</div>
      </div>
      
      <div class="signature-block">
        <div class="signature-line"></div>
        <div class="signature-title">Events Office</div>
        <div class="signature-name">GUC Events Office</div>
      </div>
    </div>
    
    <div class="seal">
      OFFICIAL<br/>CERTIFICATE<br/>${new Date().getFullYear()}
    </div>
    
    <div class="footer">
      Certificate issued on ${escapeHtml(currentDate)}<br/>
      Verification Code: CERT-${generateVerificationCode(attendeeName, workshopTitle)}
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Generate a simple verification code for the certificate
 * @param {string} name - Attendee name
 * @param {string} workshop - Workshop title
 * @returns {string} Verification code
 */
function generateVerificationCode(name, workshop) {
  const str = `${name}-${workshop}-${Date.now()}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36).toUpperCase().substring(0, 8);
}

/**
 * Escape HTML to prevent injection
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
