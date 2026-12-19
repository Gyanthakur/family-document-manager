import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Files, LayoutDashboard, Upload, Users, Tags, Clock3, Activity, Settings, LogOut, CircleHelp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/common/ThemeToggle';
import BrandLogo from '../components/common/BrandLogo';
import AppFooter from '../components/common/AppFooter';
import ProfileAvatar from '../components/common/ProfileAvatar';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const memberLinks = [
    ['/dashboard', LayoutDashboard, 'Dashboard'],
    ['/documents', Files, 'My Documents'],
    ['/family-documents', Users, 'All Family Documents'],
    ['/upload', Upload, 'Upload Documents'],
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
    ['/expiring', Clock3, 'Expiring Documents'],
    ['/settings', Settings, 'Settings'],
    ['/admin/activity', Activity, 'Activity Logs'],
    ['/how-to-use', CircleHelp, 'How to Use']
  ];
  const links = user?.role === 'admin' ? adminLinks : memberLinks;

  const signOut = async () => { await logout(); navigate('/login'); };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <BrandLogo />
        <nav>
          {links.map(([to, Icon, label]) => (
            <NavLink key={to} to={to} end={to === '/dashboard' || to === '/admin'} title={label}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="logout" onClick={signOut}><LogOut size={18} /> Logout</button>
      </aside>
      <main className="main">
        <header className="topbar">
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
