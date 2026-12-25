import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AppLayout from './layouts/AppLayout';
import LoadingIndicator from './components/common/LoadingIndicator';
import AuthPage from './pages/auth/AuthPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import Dashboard from './pages/dashboard/Dashboard';
import DocumentsPage from './pages/documents/DocumentsPage';
import DocumentPreviewPage from './pages/documents/DocumentPreviewPage';
import UploadPage from './pages/documents/UploadPage';
import ExpiringPage from './pages/documents/ExpiringPage';
import HowToUsePage from './pages/HowToUsePage';
import FamilyMembersPage from './pages/family/FamilyMembersPage';
import CategoriesPage from './pages/settings/CategoriesPage';
import SettingsPage from './pages/settings/SettingsPage';
import ActivityPage from './pages/admin/ActivityPage';

function Protected({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingIndicator label="Loading vault..." fullScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingIndicator label="Loading vault..." fullScreen />;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} /> : <AuthPage mode="login"/>}/>
      <Route path="/register" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} /> : <AuthPage mode="register"/>}/>
      <Route path="/forgot-password" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} /> : <ForgotPasswordPage/>}/>
      <Route path="/reset-password" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} /> : <ResetPasswordPage/>}/>
      <Route element={<Protected><AppLayout /></Protected>}>
        <Route path="/dashboard" element={<Dashboard/>}/>
        <Route path="/documents/:id" element={<DocumentPreviewPage/>}/>
        <Route path="/documents" element={<DocumentsPage/>}/>
        <Route path="/family-documents" element={<DocumentsPage family/>}/>
        <Route path="/how-to-use" element={<HowToUsePage/>}/>
        <Route path="/upload" element={<UploadPage/>}/>
        <Route path="/expiring" element={<ExpiringPage/>}/>
        <Route path="/expired" element={<DocumentsPage family expiry="expired"/>}/>
        <Route path="/categories" element={<CategoriesPage/>}/>
        <Route path="/settings" element={<SettingsPage/>}/>
        <Route path="/family-members" element={<FamilyMembersPage/>}/>
        <Route path="/admin" element={<Protected admin><Dashboard/></Protected>}/>
        <Route path="/admin/all-documents" element={<Protected admin><DocumentsPage admin/></Protected>}/>
        <Route path="/admin/activity" element={<Protected admin><ActivityPage/></Protected>}/>
      </Route>
      <Route path="*" element={<Navigate to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login'} />}/>
    </Routes>
  );
}

export default function App() {
  return <ThemeProvider><BrowserRouter><AuthProvider><AppRoutes/><Toaster position="top-right"/></AuthProvider></BrowserRouter></ThemeProvider>;
}
