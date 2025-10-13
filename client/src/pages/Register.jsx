import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import RegisterView from '../components/RegisterView';

export default function Register() {
  const navigate = useNavigate();
  const { handleRegister } = useAuth();
  const { showAlert } = useAlert();

  const onRegister = async (formData, isVendor) => {
    const result = await handleRegister(formData, isVendor);
    if (result.success) {
      showAlert('success', result.message);
      navigate('/dashboard');
    } else {
      showAlert('error', result.message);
    }
  };

  return (
    <div className="container">
      <h1>Event-Loop — Register</h1>
      <div className="auth-container">
        <RegisterView onRegister={onRegister} />
      </div>
    </div>
  );
}