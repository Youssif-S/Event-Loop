Client test UI for Event-Loop

Quick start
1. Open a terminal and change to the client folder:
   cd client
2. Install dependencies and start the static server:
   npm install
   npm start
3. Open http://localhost:5000 in your browser.

Notes
- The client calls the backend API at http://localhost:4000/api/auth. Make sure your backend server is running and allows CORS from http://localhost:5000. Example in Express backend:

  import cors from 'cors';
  app.use(cors({ origin: 'http://localhost:5000', credentials: true }));

- This client stores the JWT in localStorage and sends it in the Authorization header for protected requests. For production consider using HttpOnly cookies and CSRF protection.
