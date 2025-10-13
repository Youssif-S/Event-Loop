import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import DashboardComponent from '../components/Dashboard';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();
  const { showAlert } = useAlert();

  const onLogout = async () => {
    const result = await handleLogout();
    showAlert('success', result.message);
    navigate('/login');
  };

  if (!user) {
    return <div className="container"><div className="loading">Loading...</div></div>;
  }

  return <DashboardComponent user={user} onLogout={onLogout} showAlert={showAlert} />;
}