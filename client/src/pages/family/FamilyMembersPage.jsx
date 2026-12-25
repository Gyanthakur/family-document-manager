import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import ProfileAvatar from '../../components/common/ProfileAvatar';
import { useAuth } from '../../context/AuthContext';
import LoadingIndicator from '../../components/common/LoadingIndicator';

export default function FamilyMembersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', relationship: 'Other' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/family/members');
      setMembers(data.members);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Unable to load family members. Try again.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  const add = async e => {
    e.preventDefault();
    try {
      await api.post('/family/members', form);
      toast.success('Family member added');
      setForm({ name: '', email: '', phone: '', relationship: 'Other' });
      load();
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to add member'); }
  };
  return (
    <section>
      <div className="page-heading"><div><h1>Family Members</h1><p>{isAdmin ? 'Manage people who can access this vault' : 'People who can access this vault'}</p></div></div>
      {isAdmin && <form className="inline-form" onSubmit={add}>
        <label className="field-label"><span>Full name <span className="required-mark" aria-hidden="true">*</span></span>
          <input placeholder="Full name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
        </label>
        <label className="field-label"><span>Email <span className="required-mark" aria-hidden="true">*</span></span>
          <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
        </label>
        <label className="field-label">Phone
          <input placeholder="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
        </label>
        <label className="field-label">Relationship
          <select value={form.relationship} onChange={e => setForm({...form, relationship: e.target.value})}>{['Father','Mother','Husband','Wife','Brother','Sister','Son','Daughter','Grandfather','Grandmother','Other'].map(v => <option key={v}>{v}</option>)}</select>
        </label>
        <button className="primary">Add member</button>
      </form>}
      {loading ? <LoadingIndicator label="Loading family members..." /> : loadError ? <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={load}>Retry</button></div> : !members.length ? <div className="empty">No family members found</div> : <div className="member-grid">{members.map(member => {
        const isCurrentUser = String(member._id) === String(user?._id || user?.id);
        return <article className="member-card" key={member._id}>
          <ProfileAvatar className="member-avatar" name={member.name} imageId={member.profileImage} imagePath={`/auth/profile-image/${member._id}`} editable={isCurrentUser} onEdit={() => navigate('/settings')} />
          <h3>{member.name}</h3><p>{member.email}</p><span>{member.relationship}</span><small>{member.isActive ? 'Active' : 'Inactive'}</small>
        </article>;
      })}</div>}
    </section>
  );
}
