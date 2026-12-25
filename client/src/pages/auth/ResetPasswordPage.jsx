import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LoaderCircle } from 'lucide-react';
import api from '../../services/api';
import ThemeToggle from '../../components/common/ThemeToggle';
import BrandLogo from '../../components/common/BrandLogo';
import AppFooter from '../../components/common/AppFooter';
import PasswordInput from '../../components/common/PasswordInput';

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const resetToken = location.state?.resetToken || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!completed) return undefined;
    const timer = window.setTimeout(() => navigate('/login', { replace: true }), 2500);
    return () => window.clearTimeout(timer);
  }, [completed, navigate]);

  const submit = async event => {
    event.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { resetToken, password });
      setCompleted(true);
      setPassword('');
      setConfirmPassword('');
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <AppFooter auth />
      <form className="auth-card" onSubmit={submit}>
        <BrandLogo centered />
        <h1>{completed ? 'Password updated' : 'Create a new password'}</h1>
        {completed ? <>
          <p className="auth-description">Your password has been changed. Redirecting you to sign in...</p>
          <Link className="primary auth-link-button" to="/login">Sign in now</Link>
        </> : !resetToken ? <>
          <p className="auth-description">Verify your email with a new code to continue resetting your password.</p>
          <Link className="primary auth-link-button" to="/forgot-password">Verify email</Link>
        </> : <>
          <p className="auth-description">Choose a new password for your account. Use at least 8 characters.</p>
          <label className="auth-field"><span>New password</span>
            <PasswordInput
              autoComplete="new-password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              minLength={8}
              maxLength={72}
              required
            />
          </label>
          <label className="auth-field"><span>Confirm new password</span>
            <PasswordInput
              autoComplete="new-password"
              value={confirmPassword}
              onChange={event => setConfirmPassword(event.target.value)}
              minLength={8}
              maxLength={72}
              required
            />
          </label>
          <button className="primary" disabled={loading}>
            {loading ? <><LoaderCircle className="loading-indicator-icon" size={16}/> Updating...</> : 'Reset password'}
          </button>
        </>}
        {!completed && <p><Link to="/login">Back to sign in</Link></p>}
      </form>
    </div>
  );
}
