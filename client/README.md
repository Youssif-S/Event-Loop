# Event Loop - Client

React frontend for the GUC Event Management System.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm run dev
```

The app will run on `http://localhost:5000` and proxy API requests to `http://localhost:4000`.

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Tech Stack

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls

## Project Structure

```
client/
├── src/
│   ├── main.jsx       # Entry point
│   ├── App.jsx        # Root component
│   ├── App.css        # App styles
│   └── index.css      # Global styles
├── public/            # Static assets
├── index.html         # HTML template
└── vite.config.js     # Vite configuration
```

## API Integration

The Vite dev server is configured to proxy `/api` requests to the backend server at `http://localhost:4000`.

Example:

```javascript
import axios from "axios";

// This will proxy to http://localhost:4000/api/events
const response = await axios.get("/api/events");
```

## Backend CORS Setup

Your backend is already configured to allow CORS from `http://localhost:5000`:

```javascript
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5000",
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
```
