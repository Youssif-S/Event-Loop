import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaEnvelope, FaLock, FaArrowRight, FaEye, FaEyeSlash } from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    const toastId = toast.loading('Signing in...');

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Welcome back!', { id: toastId });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        const role = data.user.role;
        if (role === 'admin') navigate('/admin/dashboard');
        else if (role === 'event_office') navigate('/events-office/dashboard');
        else if (role === 'vendor') navigate('/vendor/dashboard');
        else navigate('/dashboard');
      } else {
        toast.error(data.message || 'Login failed', { id: toastId });
      }
    } catch (err) {
      toast.error('Network error. Please try again.', { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="card w-full max-w-md bg-base-100/80 backdrop-blur-xl shadow-2xl border border-white/20 rounded-[2.5rem]">
        <div className="card-body p-8 sm:p-10">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary mb-2">
              Welcome Back
            </h2>
            <p className="text-base-content/60 font-medium">Sign in to continue your journey</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="form-control">
              <label className="label pl-4">
                <span className="label-text font-bold text-base-content/70">Email Address</span>
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors group-focus-within:text-primary">
                  <FaEnvelope className="text-xl text-base-content/40" />
                </div>
                <input
                  type="email"
                  placeholder="name@guc.edu.eg"
                  className="input input-bordered w-full pl-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label pl-4">
                <span className="label-text font-bold text-base-content/70">Password</span>
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors group-focus-within:text-primary">
                  <FaLock className="text-xl text-base-content/40" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="input input-bordered w-full pl-12 pr-12 h-14 rounded-full bg-base-200/50 focus:bg-white transition-all border-transparent focus:border-primary shadow-inner focus:shadow-lg"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-base-content/40 hover:text-primary transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
                </button>
              </div>
              <label className="label pr-4">
                <span className="label-text-alt"></span>
                <a href="#" className="label-text-alt link link-primary font-bold hover:no-underline">Forgot password?</a>
              </label>
            </div>

            <button
              type="submit"
              className={`btn btn-primary w-full h-14 rounded-full text-lg font-bold shadow-lg hover:shadow-primary/40 hover:-translate-y-1 transition-all duration-300 ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              {!isLoading && 'Sign In'}
              {!isLoading && <FaArrowRight className="ml-2" />}
            </button>
          </form>

          <div className="divider my-8 font-medium text-base-content/40">OR</div>

          <div className="text-center space-y-4">
            <p className="text-base-content/60">Don't have an account?</p>
            <button
              onClick={() => navigate('/register')}
              className="btn btn-outline btn-secondary w-full h-12 rounded-full font-bold border-2 hover:bg-secondary hover:border-secondary hover:text-white transition-all"
            >
              Create New Account
            </button>
          </div>

          <div className="text-center mt-6">
            <button onClick={() => navigate('/')} className="btn btn-ghost btn-sm rounded-full text-base-content/50 hover:text-primary">
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}