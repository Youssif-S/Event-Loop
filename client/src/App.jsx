import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Alert from './components/Alert';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { postJson, getJson, API } from './utils/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [alert, setAlert] = useState({ show: false, type: '', message: '' });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      await fetchMe();
    }
    
    // Handle URL params for verification redirect
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('view') === 'login') {
      showAlert('success', 'Role verified successfully. You can now log in.');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    setIsLoading(false);
  };

  const showAlert = (type, message) => {
    setAlert({ show: true, type, message });
    setTimeout(() => setAlert({ show: false, type: '', message: '' }), 6000);
  };

  const handleRegister = async (formData, isVendor = false) => {
    const endpoint = isVendor ? '/register/vendor' : '/register';
    const r = await postJson(API + endpoint, formData);
    
    if (r.status === 201) {
      showAlert('success', isVendor ? 'Vendor registered successfully!' : 'Registered successfully!');
      if (r.body?.token) {
        localStorage.setItem('token', r.body.token);
        setToken(r.body.token);
        await fetchMe();
      }
    } else {
      showAlert('error', `Registration failed: ${r.body?.message || JSON.stringify(r.body)}`);
    }
  };

  const handleLogin = async (formData) => {
    const r = await postJson(API + '/login', formData);
    
    if (r.status === 200) {
      showAlert('success', 'Login successful! Redirecting to dashboard...');
      if (r.body?.token) {
        localStorage.setItem('token', r.body.token);
        setToken(r.body.token);
        await fetchMe();
      }
    } else {
      showAlert('error', `Login failed: ${r.body?.message || JSON.stringify(r.body)}`);
    }
  };

  const handleLogout = async () => {
    const currentToken = localStorage.getItem('token');
    if (currentToken) {
      const r = await postJson(API + '/logout', {}, currentToken);
      if (r.status === 200) {
        showAlert('success', 'Logged out successfully');
      } else {
        showAlert('error', `Logout failed: ${r.body?.message || 'Unknown error'}`);
      }
    }
    
    // Clear local state regardless of API response
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
  };

  const fetchMe = async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      setUser(null);
      return;
    }
    
    const r = await getJson(API + '/me', currentToken);
    if (r.status === 200) {
      setUser(r.body.user);
    } else {
      // Token is invalid, clear it
      localStorage.removeItem('token');
      setToken('');
      setUser(null);
      if (r.status !== 0) { // Don't show error for network issues
        showAlert('error', 'Session expired. Please log in again.');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <Router>
      <div className="app">
        <Alert alert={alert} />
        
        <Routes>
          <Route 
            path="/auth" 
            element={
              !user ? (
                <Auth onRegister={handleRegister} onLogin={handleLogin} />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            } 
          />
          
          <Route 
            path="/dashboard" 
            element={
              user ? (
                <Dashboard 
                  user={user} 
                  onLogout={handleLogout}
                  showAlert={showAlert}
                />
              ) : (
                <Navigate to="/auth" replace />
              )
            } 
          />
          
          <Route 
            path="/" 
            element={
              <Navigate to={user ? "/dashboard" : "/auth"} replace />
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;