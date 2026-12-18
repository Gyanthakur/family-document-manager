import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function FamilyMembersPage() {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', relationship: 'Other' });
  const load = () => api.get('/family/members').then(({ data }) => setMembers(data.members)).catch(() => {});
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
      <div className="page-heading"><div><h1>Family Members</h1><p>Manage people who can access this vault</p></div></div>
      <form className="inline-form" onSubmit={add}>
        <input placeholder="Full name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
        <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
        <input placeholder="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
        <select value={form.relationship} onChange={e => setForm({...form, relationship: e.target.value})}>{['Father','Mother','Husband','Wife','Brother','Sister','Son','Daughter','Grandfather','Grandmother','Other'].map(v => <option key={v}>{v}</option>)}</select>
        <button className="primary">Add member</button>
      </form>
      <div className="member-grid">{members.map(member => <article className="member-card" key={member._id}><div className="avatar">{member.name?.[0]?.toUpperCase()}</div><h3>{member.name}</h3><p>{member.email}</p><span>{member.relationship}</span><small>{member.isActive ? 'Active' : 'Inactive'}</small></article>)}</div>
    </section>
  );
}
