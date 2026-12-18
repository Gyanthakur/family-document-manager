import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/common/ThemeToggle';
import BrandLogo from '../../components/common/BrandLogo';
import AppFooter from '../../components/common/AppFooter';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', familyName: '', inviteCode: '' });
  const [loading, setLoading] = useState(false);
  const update = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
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
        {isRegister && <input name="name" placeholder="Full name" value={form.name} onChange={update} required />}
        <input name="email" type="email" placeholder="Email address" value={form.email} onChange={update} required />
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={update} required />
        {isRegister && <>
          <input name="familyName" placeholder="New family name (leave blank if joining)" value={form.familyName} onChange={update} />
          <input name="inviteCode" placeholder="Existing family invite code" value={form.inviteCode} onChange={update} />
        </>}
        <button className="primary" disabled={loading}>{loading ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}</button>
        <p>{isRegister ? 'Already have an account?' : 'New to the family vault?' } <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</Link></p>
      </form>
    </div>
  );
}
