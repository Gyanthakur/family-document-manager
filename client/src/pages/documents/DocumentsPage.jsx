import { useEffect, useState } from 'react';
import { Eye, Download, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function DocumentsPage({ admin = false }) {
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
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
        const path = admin ? '/admin/all-documents' : '/documents';
        const { data } = await api.get(path, { params: { search: search.trim() }, signal: controller.signal });
        if (active) setDocuments(data.documents);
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
  }, [admin, search, refreshKey]);

  const openDocument = async doc => {
    try {
      const { data } = await api.get(`/documents/${doc._id}/access-url`);
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to open document'); }
  };
  const downloadDocument = async doc => {
    try {
      const { data } = await api.get(`/documents/${doc._id}/download`, { responseType: 'blob' });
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
      <div className="page-heading"><div><h1>{admin ? 'All Family Documents' : 'My Documents'}</h1><p>Manage your secure document collection</p></div></div>
      <div className="search-row">
        <input className="search" type="search" aria-label="Search documents" placeholder="Search title, file name, category, tags or family member..." value={search} onChange={e => setSearch(e.target.value)} />
        {search && <button className="clear-search" type="button" onClick={() => setSearch('')}>Clear</button>}
      </div>
      {loading ? <div className="empty" role="status" aria-live="polite">Searching documents...</div> : loadError ? <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={() => setRefreshKey(value => value + 1)}>Retry</button></div> : !documents.length ? <div className="empty" role="status" aria-live="polite">{search.trim() ? `No documents found for “${search.trim()}”.` : 'No documents found'}</div> :
        <div className="table-wrap"><table><thead><tr><th>Document</th><th>Category</th><th>Owner</th><th>Type</th><th>Expiry</th><th>Actions</th></tr></thead>
          <tbody>{documents.map(doc => <tr key={doc._id}><td><strong>{doc.title}</strong><small>{doc.originalFileName}</small></td><td>{doc.category}</td><td>{doc.memberId?.name || '-'}</td><td>{doc.fileType}</td><td>{doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : '-'}</td><td><div className="actions"><button title="View document" aria-label={`View ${doc.title}`} onClick={() => openDocument(doc)}><Eye size={16}/></button><button title="Download document" aria-label={`Download ${doc.title}`} onClick={() => downloadDocument(doc)}><Download size={16}/></button><button title="Delete document" aria-label={`Delete ${doc.title}`} onClick={() => remove(doc)}><Trash2 size={16}/></button></div></td></tr>)}</tbody>
        </table></div>}
    </section>
  );
}
