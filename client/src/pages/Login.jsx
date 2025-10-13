import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import LoginView from '../components/LoginView';

export default function Login() {
  const navigate = useNavigate();
  const { handleLogin } = useAuth();
  const { showAlert } = useAlert();

  const onLogin = async (formData) => {
    const result = await handleLogin(formData);
    if (result.success) {
      showAlert('success', result.message);
      navigate('/dashboard');
    } else {
      showAlert('error', result.message);
    }
  };

  return (
    <div className="container">
      <h1>Event-Loop — Login</h1>
      <div className="auth-container">
        <LoginView onLogin={onLogin} />
      </div>
    </div>
  );
}