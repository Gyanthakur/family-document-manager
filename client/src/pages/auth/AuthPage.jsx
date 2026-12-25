import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/common/ThemeToggle';
import BrandLogo from '../../components/common/BrandLogo';
import AppFooter from '../../components/common/AppFooter';
import PasswordInput from '../../components/common/PasswordInput';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', familyName: '', inviteCode: '' });
  const [loading, setLoading] = useState(false);
  const update = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (isRegister && !form.familyName.trim() && !form.inviteCode.trim()) {
      toast.error('Enter a family name or invite code');
      return;
    }
    setLoading(true);
    try {
      const data = isRegister ? await register(form) : await login(form);
      toast.success(isRegister ? 'Account created' : 'Welcome back');
      navigate(data.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Authentication failed');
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
        <h1>{isRegister ? 'Create your vault' : 'Welcome back'}</h1>
        {isRegister && <label className="auth-field"><span>Full name <span className="required-mark" aria-hidden="true">*</span></span>
          <input name="name" autoComplete="name" value={form.name} onChange={update} required />
        </label>}
        <label className="auth-field"><span>Email address <span className="required-mark" aria-hidden="true">*</span></span>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} required />
        </label>
        <label className="auth-field"><span>Password <span className="required-mark" aria-hidden="true">*</span></span>
          <PasswordInput name="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={update} required />
        </label>
        {!isRegister && <p className="auth-forgot-password"><Link to="/forgot-password">Forgot Password?</Link></p>}
        {isRegister && <fieldset className="auth-family-fieldset">
          <legend>Family name or invite code <span className="required-mark" aria-hidden="true">*</span></legend>
          <p>Enter a family name to create a vault, or an invite code to join one.</p>
          <label className="auth-field"><span>New family name</span>
            <input name="familyName" value={form.familyName} onChange={update} />
          </label>
          <label className="auth-field"><span>Existing family invite code</span>
            <input name="inviteCode" value={form.inviteCode} onChange={update} />
          </label>
        </fieldset>}
        <button className="primary" disabled={loading}>{loading ? <><LoaderCircle className="loading-indicator-icon" size={16}/> Please wait...</> : isRegister ? 'Create account' : 'Sign in'}</button>
        <p>{isRegister ? 'Already have an account?' : 'New to the family vault?' } <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</Link></p>
      </form>
    </div>
  );
}
