# Event-Loop

**Event-Loop** is a comprehensive campus event management platform designed to streamline the organization, discovery, and participation in university events. It serves students, professors, vendors, and administrative staff with tailored interfaces and functionalities.

## 🚀 Features

### 🎓 For Students
- **Personalized Dashboard**: Wallet balance, upcoming events, recommendations, and quick actions.
- **Event Discovery**: Browse and filter events (workshops, conferences, trips, bazaars, sports).
- **Smart Registration**: 
  - Automatic schedule conflict detection with multi-event overlap warnings
  - Digital wallet integration for seamless payments
  - Event capacity management with real-time availability
  - Support for both free and paid events
- **Waitlist System**: 
  - Join waitlists for full events (free and paid)
  - Automatic promotion when spots open up
  - Balance verification for paid events before promotion
  - Smart removal if insufficient balance (can rejoin after topping up)
- **Ticket Resale Marketplace**:
  - List tickets for resale with custom pricing
  - Browse and purchase tickets from other students
  - Secure wallet-based transactions
  - Event attendee list automatically updated
- **Calendar Integration**: 
  - Add events to Google Calendar, Outlook, or download .ics files
  - View event start and end dates across all interfaces
- **My Registrations**: Track upcoming and past events with status indicators.
- **Event Feedback**: Rate and review events after attendance.
- **Favorites**: Save events for quick access.
- **Notifications**: In-app notifications for waitlist promotions, event updates, and more.
- **Gym & Courts**: View schedules and book sports facilities.
- **Wallet System**: 
  - Integrated digital wallet for all transactions
  - Top-up functionality with balance tracking
  - Transaction history with detailed descriptions
  - Automatic refunds for cancellations (2+ weeks before event)

### 👨‍🏫 For Professors & Staff
- **Workshop Management**: Propose and host academic workshops.
- **Attendance Tracking**: Monitor student participation and generate reports.
- **Polls**: Create and manage polls for feedback collection.
- **Event Analytics**: View registration statistics and attendee demographics.

### 🏪 For Vendors
- **Booth Management**: Apply for and manage event booths.
- **Loyalty Programs**: Create and track loyalty rewards for students.
- **QR Code System**: Generate and verify QR codes for purchases.
- **Revenue Tracking**: Monitor sales and financial performance.
- **Vendor Polls**: Gather customer feedback at events.

### 📅 For Events Office
- **Workshop Oversight**: Review and approve/reject pending workshop proposals.
- **Bazaar Management**: Process vendor applications for campus bazaars.
- **Loyalty Program Approval**: Review and manage vendor loyalty program requests.
- **Event Monitoring**: Track all campus events and registrations.
- **Analytics Dashboard**: Comprehensive metrics on event participation and trends.

### 🛡️ For Admins
- **User Management**: 
  - Manage all user accounts and profiles
  - Review and approve role change requests (student → vendor, etc.)
  - Handle registration approvals and permissions
- **Platform Applications**:
  - Review platform access requests
  - Manage bazaar vendor applications
  - Approve loyalty program proposals
- **Event Oversight**: Full control over all event types and categories.
- **System Configuration**: Configure platform-wide settings and permissions.
- **Comprehensive Reporting**: Access detailed attendee, revenue, and engagement reports.

## 🛠️ Tech Stack

### Client
- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS with custom components
- **Routing**: React Router v6
- **State Management**: React Context API + Local Storage
- **Icons**: React Icons (Font Awesome)
- **HTTP Client**: Axios with interceptors
- **Date Handling**: Native JavaScript Date API
- **Notifications**: Custom toast notifications

### Server
- **Runtime**: Node.js (ES6 Modules)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) with HTTP-only cookies
- **Email Service**: Nodemailer with Gmail OAuth2
- **Session Management**: Mongoose transactions for atomic operations
- **File Uploads**: Multer for document and image handling
- **Security**: Helmet, CORS, bcrypt for password hashing

## 📦 Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (Local or Atlas)
- Gmail account (for email notifications)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Advanced-Computer-Lab-2025/Event-Loop.git
   cd Event-Loop
   ```

2. **Install dependencies**
   We have a convenience script to install dependencies for both client and server:
   ```bash
   npm run install:all
   ```

### Environment Variables

Create a `.env` file in the `server` directory with the following variables:

```env
# Server Configuration
PORT=4000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/event-loop

# Authentication
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d

# Client
CLIENT_ORIGIN=http://localhost:5173

# Email Service (Gmail OAuth2)
GMAIL_USER=your-email@gmail.com
GMAIL_CLIENT_ID=your-google-oauth-client-id
GMAIL_CLIENT_SECRET=your-google-oauth-client-secret
GMAIL_REFRESH_TOKEN=your-google-oauth-refresh-token

# File Uploads
MAX_FILE_SIZE=5242880
UPLOAD_DIR=./uploads
```

### Running the Application

Start both the client and server concurrently:

```bash
npm run dev
```

Or run them separately:

```bash
# Terminal 1 - Server
cd server
npm run dev

# Terminal 2 - Client
cd client
npm run dev
```

- **Client**: http://localhost:5173
- **Server**: http://localhost:4000

## 📂 Project Structure

```
Event-Loop/
├── client/                      # React Frontend
│   ├── public/                  # Static files
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── ActionCard.jsx
│   │   │   ├── AddToCalendarButton.jsx
│   │   │   ├── ConflictWarningModal.jsx
│   │   │   ├── EventCard.jsx
│   │   │   ├── MyRegistrations.jsx
│   │   │   ├── NotificationBell.jsx
│   │   │   ├── ResaleTicketCard.jsx
│   │   │   ├── TicketListingModal.jsx
│   │   │   ├── WalletTopUp.jsx
│   │   │   └── ...
│   │   ├── pages/               # Route page components
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── EventsBrowse.jsx
│   │   │   ├── EventDetail.jsx
│   │   │   ├── EventCreate.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── MyEvents.jsx
│   │   │   └── ...
│   │   ├── router/              # Routing configuration
│   │   ├── utils/               # API clients & helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── server/                      # Express Backend
│   ├── src/
│   │   ├── controllers/         # Business logic
│   │   │   ├── registrationController.js
│   │   │   ├── waitlistController.js
│   │   │   ├── ticketTransferController.js
│   │   │   ├── eventController.js
│   │   │   └── ...
│   │   ├── models/              # Mongoose schemas
│   │   │   ├── Event.js
│   │   │   ├── EventRegistration.js
│   │   │   ├── User.js
│   │   │   ├── TicketListing.js
│   │   │   ├── Notification.js
│   │   │   └── ...
│   │   ├── routes/              # API endpoints
│   │   │   ├── eventRoutes.js
│   │   │   ├── registrationRoutes.js
│   │   │   ├── waitlistRoutes.js
│   │   │   └── ...
│   │   ├── middleware/          # Auth & validation
│   │   │   ├── authMiddleware.js
│   │   │   └── ...
│   │   ├── services/            # External services
│   │   ├── utils/               # Helper functions
│   │   ├── app.js               # Express app setup
│   │   └── server.js            # Server entry point
│   ├── uploads/                 # File storage
│   ├── package.json
│   └── .env
└── package.json                 # Root scripts
```

## 🎯 Key Features Deep Dive

### Event Registration System
- **Capacity Management**: Real-time tracking with getTotalUniqueAttendees aggregating from multiple sources
- **Duplicate Prevention**: Transaction-based checks to prevent race conditions
- **Payment Processing**: Secure wallet deductions with automatic refunds on cancellation
- **Schedule Conflicts**: Smart detection of overlapping events with detailed conflict modal

### Waitlist System
- **FIFO Queue**: First-in-first-out promotion order
- **Paid Event Support**: Balance verification and automatic payment on promotion
- **Recursive Promotion**: If next person lacks funds, system automatically tries the next person
- **Status Tracking**: 'waitlisted', 'confirmed', 'cancelled', 'removed_insufficient_balance'
- **Transaction Safety**: Each removal/promotion commits independently to prevent data loss

### Ticket Resale Marketplace
- **Peer-to-Peer**: Students can list tickets with custom pricing
- **Secure Transfers**: Wallet-based transactions with balance verification
- **Automatic Updates**: Event attendee lists updated atomically
- **Listing Management**: Sellers can modify or cancel listings

### Wallet System
- **Zero Balance Safe**: Wallets auto-initialize if missing
- **Transaction History**: Complete audit trail of all payments/refunds
- **Top-Up Interface**: Easy balance management
- **Refund Policy**: Automatic 100% refund for cancellations 2+ weeks before event

## 📜 API Endpoints

### Events
- `GET /api/events` - Browse all events with filters
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create new event (Events Office/Admin)
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Registration
- `POST /api/registrations/:eventId/register` - Register for event
- `POST /api/registrations/:id/cancel` - Cancel registration
- `GET /api/registrations/my-registrations` - Get user's registrations

### Waitlist
- `POST /api/waitlist/:eventId/join` - Join event waitlist
- `POST /api/waitlist/:eventId/leave` - Leave waitlist
- `GET /api/waitlist/:eventId` - Get waitlist for event

### Ticket Resale
- `POST /api/ticket-transfer/list` - List ticket for resale
- `POST /api/ticket-transfer/purchase/:listingId` - Purchase resale ticket
- `GET /api/ticket-transfer/event/:eventId` - Get resale listings for event

### Wallet
- `POST /api/wallet/top-up` - Add funds to wallet
- `GET /api/wallet/balance` - Get current balance
- `GET /api/wallet/transactions` - Get transaction history

## 🔐 Authentication & Authorization

The platform uses JWT-based authentication with role-based access control:

**Roles**:
- `student` - Can register for events, join waitlists, buy/sell tickets
- `professor` - Can create workshops and view attendance
- `vendor` - Can manage booths and loyalty programs
- `events_office` - Can approve workshops and manage campus events
- `admin` - Full system access and user management

**Protected Routes**: Most API endpoints require authentication via JWT token in HTTP-only cookie.

## 🧪 Testing

Run server tests:
```bash
cd server
npm test
```

## 📊 Status Enums

### EventRegistration Status
- `confirmed` - Successfully registered and paid
- `waitlisted` - On waitlist, awaiting spot
- `cancelled` - User cancelled registration
- `removed_insufficient_balance` - Removed from waitlist due to insufficient funds

### TicketListing Status
- `available` - Listed and available for purchase
- `sold` - Successfully sold
- `cancelled` - Listing cancelled by seller

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is part of the Advanced Computer Lab course at GUC.

## 👥 Team

Advanced Computer Lab - 2025

---

**Built with ❤️ for the campus community**