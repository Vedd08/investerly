import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import api from '../utils/api';
import logo1 from '../assets/investerly_logo1-removebg-preview (1).svg';
import logo2 from '../assets/investerly_logo3-removebg-preview.svg';
import '../styles/login.css';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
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
          <h2 className="auth-title">Forgot your password?</h2>
          <p className="auth-subtitle">Enter the email of your Proposal &amp; Reports account and we will send you a reset link.</p>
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
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group-premium">
              <label htmlFor="forgot-email">Email Address</label>
              <input
                id="forgot-email"
                type="email"
                className="input-premium"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                required
              />
            </div>

            <button type="submit" className="btn-premium" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="spinner" size={20} /> : "Send Reset Link"}
            </button>
          </form>
        )}

        <div className="auth-footer-premium">
          <p><Link to="/login" className="auth-link">Back to sign in</Link></p>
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

export default ForgotPassword;
