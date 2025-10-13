import { createContext, useContext, useState, useEffect } from 'react';
import { postJson, getJson, API } from '../utils/api';

// Create a context - think of this as a "shared storage box" for auth data
const AuthContext = createContext(null);

// This provider wraps your app and makes auth data available everywhere
export function AuthProvider({ children }) {
  // State variables - these hold our authentication data
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Run once when the app starts
  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      await fetchMe();
    }
    setIsLoading(false);
  };

  // Get current user info from the server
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
      localStorage.removeItem('token');
      setToken('');
      setUser(null);
    }
  };

  // Handle user registration
  const handleRegister = async (formData, isVendor = false) => {
    const endpoint = isVendor ? '/register/vendor' : '/register';
    const r = await postJson(API + endpoint, formData);
    
    if (r.status === 201) {
      if (r.body?.token) {
        localStorage.setItem('token', r.body.token);
        setToken(r.body.token);
        await fetchMe();
      }
      return { success: true, message: isVendor ? 'Vendor registered successfully!' : 'Registered successfully!' };
    } else {
      return { success: false, message: `Registration failed: ${r.body?.message || JSON.stringify(r.body)}` };
    }
  };

  // Handle user login
  const handleLogin = async (formData) => {
    const r = await postJson(API + '/login', formData);
    
    if (r.status === 200) {
      if (r.body?.token) {
        localStorage.setItem('token', r.body.token);
        setToken(r.body.token);
        await fetchMe();
      }
      return { success: true, message: 'Login successful! Redirecting to dashboard...' };
    } else {
      return { success: false, message: `Login failed: ${r.body?.message || JSON.stringify(r.body)}` };
    }
  };

  // Handle user logout
  const handleLogout = async () => {
    const currentToken = localStorage.getItem('token');
    if (currentToken) {
      await postJson(API + '/logout', {}, currentToken);
    }
    
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    return { success: true, message: 'Logged out successfully' };
  };

  // Make these values available to any component that needs them
  return (
    <AuthContext.Provider value={{
      token,
      user,
      isLoading,
      handleRegister,
      handleLogin,
      handleLogout,
      fetchMe
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use auth data in any component
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}