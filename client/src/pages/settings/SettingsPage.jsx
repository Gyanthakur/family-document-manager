import { useEffect, useState } from 'react';
import { Copy, UserRound, UsersRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const relationships = ['Father', 'Mother', 'Husband', 'Wife', 'Brother', 'Sister', 'Son', 'Daughter', 'Grandfather', 'Grandmother', 'Other'];

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', relationship: 'Other' });
  const [family, setFamily] = useState({ familyName: '', inviteCode: '' });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFamily, setSavingFamily] = useState(false);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    let active = true;
    api.get('/auth/me')
      .then(({ data }) => {
        if (!active) return;
        setProfile({
          name: data.user.name || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          relationship: data.user.relationship || 'Other'
        });
        setFamily({
          familyName: data.family?.familyName || '',
          inviteCode: data.family?.inviteCode || ''
        });
      })
      .catch(error => toast.error(error.response?.data?.message || 'Could not load account details'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const saveProfile = async event => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name: profile.name,
        phone: profile.phone,
        relationship: profile.relationship
      });
      updateUser(data.user);
      toast.success('Profile details saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const saveFamily = async event => {
    event.preventDefault();
    setSavingFamily(true);
    try {
      const { data } = await api.put('/family', { familyName: family.familyName });
      setFamily(current => ({ ...current, familyName: data.family.familyName }));
      toast.success('Family details saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save family details');
    } finally {
      setSavingFamily(false);
    }
  };

  const copyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(family.inviteCode);
      toast.success('Invite code copied');
    } catch {
      toast.error('Could not copy invite code');
    }
  };

  return (
    <section className="settings-page">
      <div className="page-heading">
        <div><h1>Account settings</h1><p>Manage your profile and family information</p></div>
      </div>
      <div className="settings-tabs" role="tablist" aria-label="Account settings">
        <button className={`settings-tab${activeTab === 'profile' ? ' active' : ''}`} role="tab" aria-selected={activeTab === 'profile'} onClick={() => setActiveTab('profile')}>
          <UserRound size={17}/> Profile details
        </button>
        <button className={`settings-tab${activeTab === 'family' ? ' active' : ''}`} role="tab" aria-selected={activeTab === 'family'} onClick={() => setActiveTab('family')}>
          <UsersRound size={17}/> Family details
        </button>
      </div>

      {loading ? <div className="panel empty">Loading account details...</div> : activeTab === 'profile' ? (
        <div className="settings-panel" role="tabpanel">
          <div className="settings-panel-heading">
            <div className="settings-panel-icon"><UserRound size={20}/></div>
            <div><h2>Personal information</h2><p>Update the details associated with your account.</p></div>
          </div>
          <form className="settings-form" onSubmit={saveProfile}>
            <label className="field-label">Full name
              <input value={profile.name} onChange={event => setProfile({ ...profile, name: event.target.value })} required autoComplete="name"/>
            </label>
            <label className="field-label">Email address
              <input type="email" value={profile.email} readOnly aria-readonly="true"/>
            </label>
            <label className="field-label">Phone number
              <input type="tel" value={profile.phone} onChange={event => setProfile({ ...profile, phone: event.target.value })} autoComplete="tel"/>
            </label>
            <label className="field-label">Relationship
              <select value={profile.relationship} onChange={event => setProfile({ ...profile, relationship: event.target.value })}>
                {relationships.map(relationship => <option key={relationship}>{relationship}</option>)}
              </select>
            </label>
            <div className="settings-form-actions"><button className="primary" disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save profile'}</button></div>
          </form>
        </div>
      ) : (
        <div className="settings-panel" role="tabpanel">
          <div className="settings-panel-heading">
            <div className="settings-panel-icon"><UsersRound size={20}/></div>
            <div><h2>Family information</h2><p>Family members use the invite code to join this vault.</p></div>
          </div>
          <form className="settings-form" onSubmit={saveFamily}>
            <label className="field-label">Family name
              <input value={family.familyName} onChange={event => setFamily({ ...family, familyName: event.target.value })} readOnly={!isAdmin} required/>
            </label>
            <label className="field-label">Family invite code
              <span className="invite-code-field">
                <input value={family.inviteCode} readOnly aria-readonly="true"/>
                <button className="icon-button" type="button" onClick={copyInviteCode} disabled={!family.inviteCode} aria-label="Copy invite code" title="Copy invite code"><Copy size={17}/></button>
              </span>
            </label>
            {isAdmin ? (
              <div className="settings-form-actions"><button className="primary" disabled={savingFamily}>{savingFamily ? 'Saving...' : 'Save family details'}</button></div>
            ) : <p className="settings-note">Only the family administrator can change the family name.</p>}
          </form>
        </div>
      )}
    </section>
  );
}
