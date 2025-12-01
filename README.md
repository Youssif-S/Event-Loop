# Event-Loop

**Event-Loop** is a comprehensive campus event management platform designed to streamline the organization, discovery, and participation in university events. It serves students, professors, vendors, and administrative staff with tailored interfaces and functionalities.

## 🚀 Features

### 🎓 For Students
- **Dashboard**: Personalized overview with wallet balance, upcoming events, and recommendations.
- **Event Discovery**: Browse and filter events (workshops, sports, concerts, etc.).
- **Registration**: Easy event registration and ticket management.
- **Wallet System**: Integrated digital wallet for payments.
- **Gym & Courts**: View schedules and book facilities.

### 👨‍🏫 For Professors & Staff
- **Workshop Management**: Propose and host academic workshops.
- **Attendance Tracking**: Monitor student participation.
- **Polls**: Create and manage polls for feedback.

### 🏪 For Vendors
- **Booth Management**: Apply for and manage event booths.
- **Loyalty Programs**: Create and track loyalty rewards for students.
- **Revenue Tracking**: Monitor sales and financial performance.

### 🛡️ For Admins & Events Office
- **User Management**: Manage accounts and role requests.
- **Event Oversight**: Approve workshops, booths, and monitor all campus activities.
- **Reporting**: Access detailed attendee and revenue reports.
- **Platform Control**: Configure system-wide settings and permissions.

## 🛠️ Tech Stack

### Client
- **Framework**: React (Vite)
- **Styling**: Tailwind CSS, DaisyUI
- **Routing**: React Router v6
- **State Management**: Context API / Local Storage
- **Integrations**: Stripe (Payments), EmailJS

### Server
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Tokens)

## 📦 Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (Local or Atlas)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Event-Loop
   ```

2. **Install dependencies**
   We have a convenience script to install dependencies for both root, client, and server:
   ```bash
   npm run install:all
   ```

### Environment Variables

Create a `.env` file in the `server` directory with the following variables:

```env
PORT=4000
MONGO_URI=mongodb://localhost:27017/event-loop
JWT_SECRET=your_jwt_secret_key
CLIENT_ORIGIN=http://localhost:5173
```

### Running the Application

Start both the client and server concurrently:

```bash
npm run dev
```

- **Client**: http://localhost:5173
- **Server**: http://localhost:4000

## 📂 Project Structure

```
Event-Loop/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Route page components
│   │   ├── router/         # App routing configuration
│   │   └── utils/          # Helper functions & API wrappers
│   └── ...
├── server/                 # Express Backend
│   ├── src/
│   │   ├── controllers/    # Request handlers
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # API route definitions
│   │   └── middleware/     # Auth & validation middleware
│   └── ...
└── package.json            # Root scripts
```

## 📜 Scripts

- `npm run dev`: Starts both client and server in development mode.
- `npm run install:all`: Installs dependencies for root, client, and server.
- `npm run server:dev`: Starts only the backend server.
- `npm run client:dev`: Starts only the frontend client.

