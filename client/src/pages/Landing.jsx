import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="container">
      <div style={{ textAlign: 'center', padding: '40px 20px' }}>
        <h1 style={{ fontSize: '32px', marginBottom: '16px' }}>
          Welcome to Event Loop
        </h1>
        <p className="small" style={{ marginBottom: '32px', fontSize: '16px' }}>
          Your campus event management platform
        </p>
        
        {user ? (
          <div>
            <p style={{ marginBottom: '16px' }}>Welcome back, {user.firstName}!</p>
            <Link to="/dashboard">
              <button className="primary">Go to Dashboard</button>
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <Link to="/login">
              <button className="primary">Login</button>
            </Link>
            <Link to="/register">
              <button>Register</button>
            </Link>
          </div>
        )}
        
        <div style={{ marginTop: '32px' }}>
          <Link to="/events/browse">
            <button>Browse Events</button>
          </Link>
        </div>
      </div>
    </div>
  );
}