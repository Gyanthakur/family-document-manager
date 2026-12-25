import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Files, LayoutDashboard, Upload, Users, Tags, Clock3, Activity, Settings, LogOut, CircleHelp, Menu, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/common/ThemeToggle';
import BrandLogo from '../components/common/BrandLogo';
import AppFooter from '../components/common/AppFooter';
import ProfileAvatar from '../components/common/ProfileAvatar';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const memberLinks = [
    ['/dashboard', LayoutDashboard, 'Dashboard'],
    ['/documents', Files, 'My Documents'],
    ['/family-documents', Users, 'All Family Documents'],
    ['/family-members', Users, 'Family Members'],
    ['/upload', Upload, 'Upload Documents'],
    ['/expired', AlertTriangle, 'Expired Documents'],
    ['/categories', Tags, 'Categories'],
    ['/expiring', Clock3, 'Expiring Documents'],
    ['/settings', Settings, 'Settings'],
    ['/how-to-use', CircleHelp, 'How to Use']
  ];
  const adminLinks = [
    ['/admin', LayoutDashboard, 'Admin Dashboard'],
    ['/admin/all-documents', Files, 'All Family Documents'],
    ['/family-members', Users, 'Family Members'],
    ['/categories', Tags, 'Categories'],
    ['/upload', Upload, 'Upload Documents'],
    ['/expired', AlertTriangle, 'Expired Documents'],
    ['/expiring', Clock3, 'Expiring Documents'],
    ['/settings', Settings, 'Settings'],
    ['/admin/activity', Activity, 'Activity Logs'],
    ['/how-to-use', CircleHelp, 'How to Use']
  ];
  const links = user?.role === 'admin' ? adminLinks : memberLinks;

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileMenuOpen]);

  const signOut = async () => { await logout(); navigate('/login'); };

  return (
    <div className="app-shell">
      <aside className={`sidebar${mobileMenuOpen ? ' sidebar-open' : ''}`} id="app-navigation">
        <BrandLogo />
        <nav>
          {links.map(([to, Icon, label]) => (
            <NavLink key={to} to={to} end={to === '/dashboard' || to === '/admin'} title={label} onClick={() => {
              setMobileMenuOpen(false);
              window.scrollTo(0, 0);
            }}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="logout" onClick={signOut}><LogOut size={18} /> Logout</button>
      </aside>
      {mobileMenuOpen && <button className="mobile-menu-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setMobileMenuOpen(false)} />}
      <main className="main">
        <header className="topbar">
          <button className="mobile-menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} aria-controls="app-navigation" onClick={() => setMobileMenuOpen(value => !value)}>
            {mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}
          </button>
          <div className="topbar-user">
            <ProfileAvatar className="topbar-avatar" name={user?.name} imageId={user?.profileImage} imagePath="/auth/profile-image" editable onEdit={() => navigate('/settings')} />
            <strong>{user?.name}</strong>
            <span className="role">{user?.role}</span>
          </div>
          <div className="topbar-actions">
            <ThemeToggle />
            <button className="logout-mobile" onClick={signOut} aria-label="Log out" title="Log out"><LogOut size={18}/></button>
          </div>
        </header>
        <div className="content"><Outlet /><AppFooter /></div>
      </main>
    </div>
  );
}
