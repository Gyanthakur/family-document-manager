import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const load = () => api.get('/categories').then(({ data }) => setCategories(data.categories)).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async e => {
    e.preventDefault();
    try { await api.post('/categories', { name }); toast.success('Category created'); setName(''); load(); } catch (error) { toast.error(error.response?.data?.message || 'Unable to create category'); }
  };
  return <section><div className="page-heading"><div><h1>Document Categories</h1><p>Organize your family files</p></div></div>
    <form className="inline-form" onSubmit={add}><label className="field-label"><span>Category name <span className="required-mark" aria-hidden="true">*</span></span><input placeholder="New category name" value={name} onChange={e => setName(e.target.value)} required/></label><button className="primary">Add category</button></form>
    <div className="category-grid">{categories.map(category => <article className="category-card" key={category._id}><h3>{category.name}</h3><p>{category.description || 'Custom category'}</p></article>)}</div>
  </section>;
}
