# Gmail OAuth2 Setup Guide

This guide will help you set up Gmail OAuth2 authentication for sending verification emails.

## Prerequisites

- A Google account
- Access to Google Cloud Console

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a Project" > "New Project"
3. Enter project name (e.g., "Event-Loop-Email")
4. Click "Create"

## Step 2: Enable Gmail API

1. In your project, go to "APIs & Services" > "Library"
2. Search for "Gmail API"
3. Click on it and press "Enable"

## Step 3: Configure OAuth Consent Screen

1. Go to "APIs & Services" > "OAuth consent screen"
2. Select "External" (or "Internal" if using Google Workspace)
3. Click "Create"
4. Fill in required fields:
   - App name: "Event Loop"
   - User support email: Your email
   - Developer contact email: Your email
5. Click "Save and Continue"
6. On Scopes page, click "Add or Remove Scopes"
7. Add the following scope:
   - `https://mail.google.com/` (Full Gmail access)
8. Click "Save and Continue"
9. Add test users (your Gmail address)
10. Click "Save and Continue"

## Step 4: Create OAuth2 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Select "Web application"
4. Name it "Event Loop Mail Client"
5. Add authorized redirect URIs:
   ```
   https://developers.google.com/oauthplayground
   ```
6. Click "Create"
7. **SAVE** your Client ID and Client Secret - you'll need these!

## Step 5: Get Refresh Token

1. Go to [Google OAuth2 Playground](https://developers.google.com/oauthplayground)
2. Click the gear icon (⚙️) in the top right
3. Check "Use your own OAuth credentials"
4. Enter your:
   - OAuth Client ID
   - OAuth Client Secret
5. Click "Close"
6. In the left panel, scroll down and select "Gmail API v1"
7. Select `https://mail.google.com/`
8. Click "Authorize APIs"
9. Sign in with your Google account
10. Click "Allow" to grant permissions
11. Click "Exchange authorization code for tokens"
12. **SAVE** the "Refresh token" - you'll need this!

## Step 6: Configure Environment Variables

Create a `.env` file in the `server` directory with the following variables:

```env
# Gmail OAuth2 Configuration
GMAIL_USER=your-email@gmail.com
GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REFRESH_TOKEN=your-refresh-token
GMAIL_REDIRECT_URI=https://developers.google.com/oauthplayground

# Server Configuration
API_URL=http://localhost:4000
CLIENT_ORIGIN=http://localhost:5173

# MongoDB
MONGO_URI=your-mongo-connection-string

# JWT
JWT_SECRET=your-jwt-secret
```

### Variable Descriptions:

- **GMAIL_USER**: The Gmail address that will send emails
- **GMAIL_CLIENT_ID**: From Step 4 (OAuth2 credentials)
- **GMAIL_CLIENT_SECRET**: From Step 4 (OAuth2 credentials)
- **GMAIL_REFRESH_TOKEN**: From Step 5 (OAuth Playground)
- **GMAIL_REDIRECT_URI**: Keep as `https://developers.google.com/oauthplayground`
- **API_URL**: Your backend server URL
- **CLIENT_ORIGIN**: Your frontend application URL

## Step 7: Test the Setup

1. Start your server:

   ```bash
   npm start
   ```

2. Register a new student account through your application

3. Check the email inbox for the verification email

4. Click the verification link

5. You should be redirected to the login page

## Troubleshooting

### "Invalid grant" error

- Your refresh token may have expired
- Go back to OAuth Playground and generate a new refresh token
- Update your `.env` file

### "User rate limit exceeded"

- Gmail has sending limits (500 emails/day for free accounts)
- Consider upgrading to Google Workspace for higher limits

### "Access denied"

- Make sure you added the correct scope (`https://mail.google.com/`)
- Verify your test users are added in the OAuth consent screen

### Emails not sending

- Check your server logs for detailed error messages
- Verify all environment variables are set correctly
- Make sure Gmail API is enabled in your project
- Check that your refresh token is valid

### "App not verified" warning

- This is normal for testing
- Click "Advanced" > "Go to [App Name] (unsafe)" to proceed
- For production, submit your app for verification

## Security Best Practices

1. **Never commit `.env` file** to version control
2. Add `.env` to your `.gitignore` file
3. Use different credentials for development and production
4. Rotate your client secret periodically
5. Monitor API usage in Google Cloud Console
6. Set up API usage quotas and alerts

## Production Considerations

1. **App Verification**: Submit your app for Google verification
2. **Workspace Account**: Consider using Google Workspace for higher sending limits
3. **Email Queue**: Implement an email queue system for reliability
4. **Rate Limiting**: Add rate limiting to prevent abuse
5. **Monitoring**: Set up logging and monitoring for email delivery
6. **Backup Service**: Have a fallback email service (SendGrid, AWS SES)

## Rate Limits

Gmail API has the following limits:

- **Free Gmail Account**: 500 emails/day
- **Google Workspace**: 2,000 emails/day (or more with request)
- **API Quota**: 1 billion quota units/day
- **Per-user rate limit**: 250 quota units/user/second

## Alternative: App Passwords (Less Secure)

If OAuth2 is too complex for development, you can use App Passwords:

1. Enable 2-Step Verification on your Google Account
2. Go to [App Passwords](https://myaccount.google.com/apppasswords)
3. Generate an app password for "Mail"
4. Use this in your `.env`:

```env
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-16-char-app-password
```

⚠️ **Warning**: App Passwords are less secure than OAuth2. Use OAuth2 for production.

## Resources

- [Gmail API Documentation](https://developers.google.com/gmail/api)
- [OAuth2 Playground](https://developers.google.com/oauthplayground)
- [Google Cloud Console](https://console.cloud.google.com/)
- [Nodemailer OAuth2](https://nodemailer.com/smtp/oauth2/)

## Support

If you encounter issues:

1. Check server logs for detailed error messages
2. Verify all credentials are correct
3. Ensure Gmail API is enabled
4. Check API quotas in Google Cloud Console
5. Review the troubleshooting section above
