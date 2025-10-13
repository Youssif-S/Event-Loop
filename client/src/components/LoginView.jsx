export default function LoginView({ onLogin, onLogout, onClearToken }) {
    const handleSubmit = async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const data = {
        email: formData.get('email').trim(),
        password: formData.get('password')
      };
      await onLogin(data);
    };
  
    return (
      <form onSubmit={handleSubmit}>
        <h3>Login</h3>
        <label>Email</label>
        <input name="email" placeholder="user@guc.edu.eg" required />
        <label>Password</label>
        <input name="password" type="password" required />
        <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
          <button className="primary" type="submit">Login</button>
        </div>
      </form>
    );
  }