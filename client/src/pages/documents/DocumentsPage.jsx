import { useEffect, useState } from 'react';
import { Eye, Download, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingIndicator from '../../components/common/LoadingIndicator';

export default function DocumentsPage({ admin = false, family = false, expiry = '' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setLoadError('');
      try {
        const path = admin ? '/admin/all-documents' : (family ? '/documents/family' : '/documents');
        const { data } = await api.get(path, { params: { search: search.trim(), page, limit: 20, ...(family ? { scope: 'family' } : {}), ...(expiry ? { expiry } : {}) }, signal: controller.signal });
        if (active) {
          setDocuments(data.documents);
          setPagination(data.pagination);
        }
      } catch (error) {
        if (active) setLoadError(error.response?.data?.message || 'Unable to load documents. Try again.');
      } finally {
        if (active) setLoading(false);
      }
    }, search.trim() ? 180 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [admin, family, expiry, search, page, refreshKey]);

  const openDocument = doc => navigate(`/documents/${doc._id}${family || admin ? '?scope=family' : ''}`);
  const downloadDocument = async doc => {
    try {
      const { data } = await api.get(`/documents/${doc._id}/download`, { params: family ? { scope: 'family' } : {}, responseType: 'blob' });
      const link = document.createElement('a');
      const fileUrl = URL.createObjectURL(data);
      const extension = doc.fileType === 'pdf'
        ? 'pdf'
        : ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[doc.mimeType] || 'jpg');
      const title = (doc.title || 'document')
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
        .replace(/(?:\.(?:jpe?g|png|webp|pdf))+$/i, '')
        .trim();
      link.href = fileUrl;
      link.download = `${title || 'document'}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to download document'); }
  };
  const remove = async doc => {
    if (!window.confirm(`Permanently delete "${doc.title}"?`)) return;
    try {
      await api.delete(`/documents/${doc._id}`);
      toast.success('Document deleted');
      setRefreshKey(value => value + 1);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete document');
    }
  };

  return (
    <section>
      <div className="page-heading"><div><h1>{expiry === 'expired' ? 'Expired Documents' : admin || family ? 'All Family Documents' : 'My Documents'}</h1><p>{expiry === 'expired' ? 'Documents that have passed their expiry date' : family ? 'View documents uploaded by every family member' : 'Manage your secure document collection'}</p></div></div>
      <div className="search-row">
        <input className="search" type="search" aria-label="Search documents" placeholder="Search title, file name, category, tags or family member..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        {search && <button className="clear-search" type="button" onClick={() => { setSearch(''); setPage(1); }}>Clear</button>}
      </div>
      {loading ? <LoadingIndicator label="Loading documents..." /> : loadError ? <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={() => setRefreshKey(value => value + 1)}>Retry</button></div> : !documents.length ? <div className="empty" role="status" aria-live="polite">{search.trim() ? `No documents found for “${search.trim()}”.` : expiry === 'expired' ? 'No expired documents found' : 'No documents found'}</div> :
        <div className="table-wrap"><table><thead><tr><th>Document</th><th>Category</th><th>Owner</th><th>Type</th><th>Expiry</th><th>Actions</th></tr></thead>
          <tbody>{documents.map(doc => {
            const ownerId = typeof doc.memberId === 'object' ? doc.memberId?._id : doc.memberId;
            const canDelete = user?.role === 'admin' || String(ownerId) === String(user?._id);
            return <tr key={doc._id}><td><button className="document-title-link" onClick={() => openDocument(doc)}>{doc.title}</button><small>{doc.originalFileName}</small></td><td>{doc.category}</td><td>{doc.memberId?.name || '-'}</td><td>{doc.fileType}</td><td>{doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : '-'}</td><td><div className="actions"><button title="Preview document" aria-label={`Preview ${doc.title}`} onClick={() => openDocument(doc)}><Eye size={16}/></button><button title="Download document" aria-label={`Download ${doc.title}`} onClick={() => downloadDocument(doc)}><Download size={16}/></button>{canDelete && <button title="Delete document" aria-label={`Delete ${doc.title}`} onClick={() => remove(doc)}><Trash2 size={16}/></button>}</div></td></tr>;
          })}</tbody>
        </table></div>}
      {!loading && !loadError && documents.length > 0 && pagination.pages > 1 && <nav className="pagination" aria-label="Document pages">
        <span>Showing {(page - 1) * pagination.limit + 1}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}</span>
        <div>
          <button type="button" className="secondary" onClick={() => setPage(value => value - 1)} disabled={page <= 1}>Previous</button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button type="button" className="secondary" onClick={() => setPage(value => value + 1)} disabled={page >= pagination.pages}>Next</button>
        </div>
      </nav>}
    </section>
  );
}
