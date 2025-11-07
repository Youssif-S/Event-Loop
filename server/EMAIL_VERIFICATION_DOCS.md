# Email Verification System Documentation

## Overview

This application uses Gmail API OAuth2 for sending verification emails to both students and faculty members. The system has been migrated from EmailJS (frontend) to a secure backend implementation.

## Features

### 1. Student Email Verification

- **When**: Automatically triggered upon student registration
- **Purpose**: Verify student email addresses before allowing login
- **Token Expiration**: 24 hours
- **Flow**:
  1. Student registers → Account created with `isVerified: false`
  2. Verification email sent with unique token
  3. Student clicks link in email
  4. Token validated, account marked as verified
  5. User redirected to login page
  6. Login now allowed

### 2. Faculty Role Verification

- **When**: Admin approves role request for Staff/TA/Professor
- **Purpose**: Verify faculty email before granting elevated privileges
- **Token Expiration**: 24 hours
- **Flow**:
  1. Faculty member registers → Creates `RoleRequest`
  2. Admin reviews and approves request
  3. Verification email sent to faculty
  4. Faculty clicks link in email
  5. Token validated, role upgraded
  6. User redirected to login page

## Architecture

### Backend Components

#### 1. Email Service (`server/src/services/emailService.js`)

**Functions:**

- `createTransporter()` - Creates OAuth2-authenticated nodemailer transporter
- `sendStudentVerificationEmail(email, name, verificationLink)` - Sends HTML email to students
- `sendRoleVerificationEmail(email, name, verificationLink, role)` - Sends HTML email to faculty

**Configuration:**
Uses environment variables:

- `GMAIL_USER` - Sender email address
- `GMAIL_CLIENT_ID` - OAuth2 client ID
- `GMAIL_CLIENT_SECRET` - OAuth2 client secret
- `GMAIL_REFRESH_TOKEN` - OAuth2 refresh token
- `GMAIL_REDIRECT_URI` - OAuth2 redirect URI

**Email Templates:**

- Professional HTML design with gradient headers
- Responsive layout
- Clear call-to-action buttons
- Expiration warnings
- Fallback text links
- Consistent branding

#### 2. User Model (`server/src/models/User.js`)

**New Fields:**

```javascript
verificationToken: String; // Random 32-byte hex token
verificationTokenExpires: Date; // Token expiration (24 hours from creation)
```

**Existing Verification:**

```javascript
isVerified: Boolean; // Email verification status
```

#### 3. Auth Controller (`server/src/controllers/authController.js`)

**Modified Functions:**

##### `register()` (Lines 32-95)

- Students now start with `isVerified: false`
- Generates verification token: `crypto.randomBytes(32).toString('hex')`
- Sets token expiration: `Date.now() + 24 * 60 * 60 * 1000`
- Sends verification email via Gmail API
- Returns message: "Please check your email to verify your account"
- Email failure doesn't block registration (logged as error)

##### `sendRoleVerification()` (Lines 341-385)

- Changed from frontend EmailJS to backend Gmail API
- Sends email directly from server
- Rollback mechanism if email fails (status back to pending)
- Returns success message instead of verification link

##### `resendRoleVerification()` (Lines 387-422)

- Migrated to Gmail API
- Same email sending logic as sendRoleVerification
- Error handling with rollback

**New Functions:**

##### `verifyEmail()` (Lines 420-450)

```javascript
// Handles GET /api/auth/verify-email?token=xxx
// Validates token and expiration
// Marks user as verified
// Clears verification token
// Redirects to login page
```

##### `verifyRole()` (Existing, unchanged)

```javascript
// Handles GET /api/auth/verify-role?token=xxx
// Validates token and expiration
// Updates user role
// Clears role request
// Redirects to login page
```

#### 4. Routes (`server/src/routes/auth.js`)

**Public Routes:**

```javascript
GET  /api/auth/verify-email?token=xxx  // Student email verification
GET  /api/auth/verify-role?token=xxx   // Faculty role verification
```

**Authentication Routes:**

```javascript
POST / api / auth / register; // Student registration
POST / api / auth / register / vendor; // Vendor registration
POST / api / auth / login; // Login (checks isVerified)
```

**Admin Routes:**

```javascript
GET  /api/auth/role-requests                  // List pending requests
POST /api/auth/role-requests/:id/send         // Send verification email
POST /api/auth/role-requests/:id/resend       // Resend verification email
POST /api/auth/role-requests/:id/deny         // Deny role request
```

### Frontend Integration

#### Login Verification Check (`server/src/controllers/authController.js`)

```javascript
// Existing check in login() function
if (!user.isVerified && user.role !== "admin") {
  return res.status(403).json({
    message: "Please verify your email address before logging in.",
  });
}
```

#### Success Redirect

After verification, users are redirected to:

```
${CLIENT_ORIGIN}/login?verified=true
```

Frontend can detect `?verified=true` and show a success message.

## Security Features

### Token Security

- **Random Generation**: `crypto.randomBytes(32).toString('hex')` (64 character hex)
- **Expiration**: 24-hour validity period
- **Single Use**: Token cleared after successful verification
- **Database Validation**: Token checked against database, not URL manipulation
- **Expiration Check**: Expired tokens return error

### Email Security

- **OAuth2 Authentication**: More secure than username/password
- **Server-Side Sending**: Email logic not exposed to frontend
- **Rate Limiting**: Consider adding rate limits to prevent abuse
- **Token Clearing**: Tokens removed from database after use

### Error Handling

- Email failures don't block registration (logged for admin review)
- Rollback mechanism for role verification failures
- Detailed error logging for troubleshooting
- User-friendly error messages

## Email Templates

### Student Verification Email

**Subject**: "Verify Your Email Address - Event Loop"

**Content**:

- Gradient blue header with logo
- Personalized greeting
- Clear instructions
- Large "Verify Email Address" button
- Expiration warning (24 hours)
- Fallback text link
- Auto-redirect explanation
- Footer with support information

### Role Verification Email

**Subject**: "Verify Your Role Request - Event Loop"

**Content**:

- Gradient green header with logo
- Personalized greeting with role badge
- Role-specific messaging
- Large "Verify My Account" button
- Expiration warning (24 hours)
- Fallback text link
- Auto-redirect explanation
- Footer with support information

## API Endpoints

### Student Verification Flow

#### 1. Register Student

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "uniId": "STU123456",
  "email": "john.doe@example.com",
  "password": "securePassword123",
  "role": "student"
}
```

**Response** (Success):

```json
{
  "message": "Registration successful! Please check your email to verify your account."
}
```

#### 2. Verify Email (User clicks link)

```http
GET /api/auth/verify-email?token=abc123...xyz789
```

**Response**: Redirect to `http://localhost:5173/login?verified=true`

#### 3. Login (After verification)

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john.doe@example.com",
  "password": "securePassword123"
}
```

**Response** (Success):

```json
{
  "token": "jwt-token-here",
  "user": {
    "_id": "...",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "student",
    "isVerified": true
  }
}
```

**Response** (Unverified):

```json
{
  "message": "Please verify your email address before logging in."
}
```

### Faculty Verification Flow

#### 1. Register Faculty

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Dr. Jane Smith",
  "uniId": "FAC789012",
  "email": "jane.smith@example.edu",
  "password": "securePassword456",
  "role": "professor"
}
```

**Response**:

```json
{
  "message": "Registration successful! Your role request is pending admin approval."
}
```

#### 2. Admin Approves and Sends Verification

```http
POST /api/auth/role-requests/:id/send
Authorization: Bearer admin-jwt-token
```

**Response**:

```json
{
  "message": "Verification email sent successfully"
}
```

#### 3. Faculty Verifies (Clicks link)

```http
GET /api/auth/verify-role?token=xyz789...abc123
```

**Response**: Redirect to `http://localhost:5173/login?verified=true`

#### 4. Resend Verification (If needed)

```http
POST /api/auth/role-requests/:id/resend
Authorization: Bearer admin-jwt-token
```

**Response**:

```json
{
  "message": "Verification email resent successfully"
}
```

## Testing Guide

### Prerequisites

1. Gmail OAuth2 credentials configured (see `GMAIL_OAUTH_SETUP.md`)
2. MongoDB running
3. Server and client running

### Test Student Verification

1. **Register a new student**:

   - Go to `/register`
   - Fill in student details
   - Submit form

2. **Check email**:

   - Open the email inbox
   - Find "Verify Your Email Address" email
   - Verify email design and content

3. **Click verification link**:

   - Click "Verify Email Address" button
   - Should redirect to login page with `?verified=true`

4. **Try to login before verification** (separate test):

   - Register a student
   - DON'T click verification link
   - Try to login
   - Should get 403 error: "Please verify your email address"

5. **Login after verification**:
   - Click verification link
   - Login with credentials
   - Should succeed and redirect to dashboard

### Test Role Verification

1. **Register faculty member**:

   - Go to `/register`
   - Select Staff/TA/Professor role
   - Submit form

2. **Admin reviews request**:

   - Login as admin
   - Go to Admin Panel > Role Requests
   - Find the new request
   - Click "Send Verification Email"

3. **Check email**:

   - Open faculty email inbox
   - Find "Verify Your Role Request" email
   - Verify role badge displays correctly

4. **Click verification link**:

   - Click "Verify My Account" button
   - Should redirect to login page

5. **Login as faculty**:
   - Login with credentials
   - Should have elevated role permissions

### Test Token Expiration

1. Register a student
2. Get verification token from database:
   ```javascript
   db.users.findOne({ email: "test@example.com" });
   ```
3. Manually set token expiration to past:
   ```javascript
   db.users.updateOne(
     { email: "test@example.com" },
     { $set: { verificationTokenExpires: new Date("2020-01-01") } }
   );
   ```
4. Try to verify with token
5. Should get "Invalid or expired verification token"

### Test Resend Functionality

1. Register faculty member
2. Admin sends verification
3. Faculty doesn't click link
4. Admin clicks "Resend Verification"
5. Faculty receives new email
6. Both old and new tokens should work (until one is used)

## Error Scenarios

### Common Errors and Solutions

#### "Missing verification token"

- **Cause**: Token parameter not in URL
- **Solution**: Check email link format

#### "Invalid or expired verification token"

- **Cause**: Token doesn't exist or has expired (>24 hours)
- **Solution**: Request new verification email

#### "Failed to send verification email"

- **Cause**: Gmail OAuth2 credentials invalid or expired
- **Solution**: Check environment variables, regenerate refresh token

#### "Please verify your email address before logging in"

- **Cause**: User trying to login without verifying email
- **Solution**: Check email and click verification link

#### "User not found"

- **Cause**: Email doesn't exist in database
- **Solution**: Register first

## Monitoring and Logging

### Server Logs

The application logs the following events:

**Success Events**:

```
✅ Verification email sent to: user@example.com
✅ Student email verified: user@example.com
✅ Role verified successfully for: user@example.com
```

**Error Events**:

```
❌ Failed to send verification email to: user@example.com
❌ Email verification error: [error details]
❌ Role verification error: [error details]
```

### Recommended Monitoring

1. **Email Delivery Rate**: Track successful vs failed email sends
2. **Verification Rate**: Track % of users who verify within 24 hours
3. **Token Expiration**: Monitor how many tokens expire unused
4. **Error Patterns**: Look for recurring email sending errors
5. **Gmail API Quota**: Monitor API usage in Google Cloud Console

## Maintenance

### Regular Tasks

1. **Clean Expired Tokens** (Optional):

   ```javascript
   // Add a cron job to remove expired tokens
   db.users.updateMany(
     { verificationTokenExpires: { $lt: new Date() } },
     { $unset: { verificationToken: "", verificationTokenExpires: "" } }
   );
   ```

2. **Review Failed Emails**:

   - Check server logs for failed email sends
   - Investigate patterns
   - Verify Gmail API quota

3. **Rotate OAuth2 Credentials**:

   - Regenerate client secret every 6-12 months
   - Update `.env` file
   - Restart server

4. **Monitor Gmail Limits**:
   - Free Gmail: 500 emails/day
   - Google Workspace: 2,000 emails/day
   - Consider email queue for high traffic

## Future Enhancements

### Recommended Improvements

1. **Resend Verification for Students**:

   - Add endpoint for students to request new verification email
   - Rate limit to prevent abuse

2. **Email Queue System**:

   - Use Bull or Bee-Queue for reliable email delivery
   - Retry failed emails
   - Better scalability

3. **Email Templates Admin Panel**:

   - Allow admins to customize email content
   - Preview emails before sending
   - Multi-language support

4. **SMS Verification Alternative**:

   - Offer SMS as backup verification method
   - Use Twilio or similar service

5. **Verification Analytics**:

   - Dashboard showing verification rates
   - Time-to-verification metrics
   - Failed verification tracking

6. **Email Preferences**:
   - Allow users to opt-in/out of certain emails
   - Notification preferences

## Troubleshooting

### Issue: Emails Not Sending

**Check:**

1. Environment variables set correctly
2. Gmail API enabled in Google Cloud Console
3. Refresh token valid (regenerate if needed)
4. Server logs for detailed error messages
5. Gmail sending limits not exceeded

### Issue: Token Expired

**Solution:**

- Student: Need to implement resend verification endpoint
- Faculty: Admin can click "Resend Verification" button

### Issue: Redirect Not Working

**Check:**

1. `CLIENT_ORIGIN` environment variable correct
2. Frontend running on expected port
3. CORS configuration allows redirects

### Issue: Login Still Blocked After Verification

**Check:**

1. User's `isVerified` field in database
2. Token cleared from database
3. Cache issues (hard refresh browser)

## Support

For additional help:

1. Review `GMAIL_OAUTH_SETUP.md` for credential setup
2. Check server logs for detailed errors
3. Verify all environment variables
4. Test with different email addresses
5. Check Gmail API quota in Google Cloud Console

## Version History

- **v1.0**: Initial EmailJS implementation (deprecated)
- **v2.0**: Gmail API OAuth2 migration (current)
  - Student email verification added
  - Role verification migrated to Gmail API
  - Backend-controlled email sending
  - Professional HTML templates
  - 24-hour token expiration
  - Security improvements
