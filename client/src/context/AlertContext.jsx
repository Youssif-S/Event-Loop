import { createContext, useContext, useState } from 'react';

// Create context for alerts (success messages, error messages, etc.)
const AlertContext = createContext(null);

// Provider that manages alert state
export function AlertProvider({ children }) {
  // State: { show: true/false, type: 'success'/'error', message: 'text' }
  const [alert, setAlert] = useState({ show: false, type: '', message: '' });

  // Function to show an alert
  const showAlert = (type, message) => {
    setAlert({ show: true, type, message });
    
    // Auto-hide after 6 seconds
    setTimeout(() => {
      setAlert({ show: false, type: '', message: '' });
    }, 6000);
  };

  return (
    <AlertContext.Provider value={{ alert, showAlert }}>
      {children}
    </AlertContext.Provider>
  );
}

// Custom hook to use alerts in any component
export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within AlertProvider');
  }
  return context;
}