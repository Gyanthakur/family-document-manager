import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LoaderCircle } from 'lucide-react';
import api from '../../services/api';
import ThemeToggle from '../../components/common/ThemeToggle';
import BrandLogo from '../../components/common/BrandLogo';
import AppFooter from '../../components/common/AppFooter';

const RESEND_COOLDOWN_SECONDS = 45;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('email');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setResendCooldown(seconds => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const sendOtp = async event => {
    if (event) event.preventDefault();
    if (loading || (step === 'otp' && resendCooldown > 0)) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setStep('otp');
      setOtp('');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not request a verification code');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async event => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-reset-otp', { email: email.trim(), otp });
      navigate('/reset-password', { replace: true, state: { resetToken: data.resetToken } });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not verify the code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <AppFooter auth />
      <form className="auth-card" onSubmit={step === 'email' ? sendOtp : verifyOtp}>
        <BrandLogo centered />
        <h1>{step === 'email' ? 'Forgot password?' : 'Verify your email'}</h1>
        {step === 'email' ? <>
          <p className="auth-description">Enter your account email. If it is registered, we’ll send a six-digit code that expires in 5 minutes.</p>
          <label className="auth-field"><span>Email address</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
          </label>
          <button className="primary" disabled={loading}>
            {loading ? <><LoaderCircle className="loading-indicator-icon" size={16}/> Sending...</> : 'Send verification code'}
          </button>
        </> : <>
          <p className="auth-description">If this email is registered, a six-digit code was sent to <strong>{email}</strong>. Enter it before it expires.</p>
          <label className="auth-field"><span>Verification code</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={otp}
              onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
          </label>
          <button className="primary" disabled={loading || otp.length !== 6}>
            {loading ? <><LoaderCircle className="loading-indicator-icon" size={16}/> Verifying...</> : 'Verify code'}
          </button>
          <p>Didn’t receive a code?{' '}
            <button className="auth-inline-button" type="button" disabled={loading || resendCooldown > 0} onClick={() => sendOtp()}>
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
            </button>
          </p>
          <p><button className="auth-inline-button" type="button" disabled={loading} onClick={() => { setStep('email'); setOtp(''); }}>Change email</button></p>
        </>}
        <p><Link to="/login">Back to sign in</Link></p>
      </form>
    </div>
  );
}
