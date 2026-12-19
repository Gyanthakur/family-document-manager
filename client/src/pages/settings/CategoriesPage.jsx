import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import LoadingIndicator from '../../components/common/LoadingIndicator';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Unable to load categories. Try again.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  const add = async e => {
    e.preventDefault();
    try { await api.post('/categories', { name }); toast.success('Category created'); setName(''); load(); } catch (error) { toast.error(error.response?.data?.message || 'Unable to create category'); }
  };
  return <section><div className="page-heading"><div><h1>Document Categories</h1><p>Organize your family files</p></div></div>
    <form className="inline-form" onSubmit={add}><label className="field-label"><span>Category name <span className="required-mark" aria-hidden="true">*</span></span><input placeholder="New category name" value={name} onChange={e => setName(e.target.value)} required/></label><button className="primary">Add category</button></form>
    {loading ? <LoadingIndicator label="Loading categories..." /> : loadError ? <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={load}>Retry</button></div> : !categories.length ? <div className="empty">No categories found</div> : <div className="category-grid">{categories.map(category => <article className="category-card" key={category._id}><h3>{category.name}</h3><p>{category.description || 'Custom category'}</p></article>)}</div>}
  </section>;
}
