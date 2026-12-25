import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import api from '../utils/api';
import logo1 from '../assets/investerly_logo1-removebg-preview (1).svg';
import logo2 from '../assets/investerly_logo3-removebg-preview.svg';
import '../styles/login.css';

const ResetPassword = () => {
  // The emailed link carries the token after "#", which browsers never send to servers
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(token ? '' : 'This reset link is incomplete. Please request a new one.');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) return setError('Passwords do not match');

    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
      setSuccessMsg(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-split-container">
      <div className="auth-form-side">
        <Link to="/" className="auth-logo">
          <img src={logo1} alt="Investerly Logo 1" className="auth-logo-img logo1" />
          <img src={logo2} alt="Investerly Logo 2" className="auth-logo-img logo2" />
        </Link>

        <div className="auth-header">
          <h2 className="auth-title">Choose a new password</h2>
          <p className="auth-subtitle">You will be signed out on all devices.</p>
        </div>

        {error && (
          <div className="premium-alert error" role="alert">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {successMsg ? (
          <div className="premium-alert success" role="status" style={{ backgroundColor: '#e6f7eb', color: '#107a38', border: '1px solid #c2ebd1' }}>
            <CheckCircle size={18} /> {successMsg}
          </div>
        ) : token && (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group-premium">
              <label htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                className="input-premium"
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                required
              />
            </div>

            <div className="input-group-premium">
              <label htmlFor="confirm-password">Confirm Password</label>
              <input
                id="confirm-password"
                type="password"
                className="input-premium"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat the new password"
                required
              />
            </div>

            <button type="submit" className="btn-premium" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="spinner" size={20} /> : "Update Password"}
            </button>
          </form>
        )}

        <div className="auth-footer-premium">
          <p><Link to="/login" className="auth-link">Go to sign in</Link>{" · "}<Link to="/forgot-password" className="auth-link">Request a new link</Link></p>
        </div>
      </div>

      <div className="auth-visual-side">
        <div className="visual-orb orb-primary"></div>
        <div className="visual-orb orb-secondary"></div>
        <div className="visual-content">
          <h2>Accelerate your financial growth.</h2>
          <p>Generate proposals and plan your investments with Investerly.</p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
