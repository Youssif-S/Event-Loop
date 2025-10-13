import { useState } from 'react';
import Tabs from './Tabs';
import RegisterView from './RegisterView';
import LoginView from './LoginView';

export default function Auth({ onRegister, onLogin }) {
  const [activeMainTab, setActiveMainTab] = useState('login');

  const mainTabs = [
    { id: 'login', label: 'Login' },
    { id: 'register', label: 'Register' }
  ];

  return (
    <div className="container">
      <h1>Event-Loop — Authentication</h1>
      <p className="small">
        Backend base: <code>http://localhost:4000/api/auth</code>
      </p>

      <div className="auth-container">
        <Tabs 
          tabs={mainTabs}
          activeTab={activeMainTab}
          onTabChange={setActiveMainTab}
          style={{ marginBottom: '16px' }}
        />

        {activeMainTab === 'register' && (
          <RegisterView onRegister={onRegister} />
        )}

        {activeMainTab === 'login' && (
          <LoginView 
            onLogin={onLogin}
            onLogout={() => {}} // Not needed on auth page
            onClearToken={() => {
              localStorage.removeItem('token');
              window.location.reload();
            }}
          />
        )}

        <div className="note">
          <div className="small">
            Tip: After login you'll be redirected to your dashboard.
          </div>
        </div>
      </div>
    </div>
  );
}