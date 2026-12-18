import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function ExpiringPage() {
  const [documents, setDocuments] = useState([]);
  useEffect(() => { api.get('/admin/expiring-documents').then(({ data }) => setDocuments(data.documents)).catch(() => api.get('/documents?expiry=soon').then(({ data }) => setDocuments(data.documents)).catch(() => {})); }, []);
  return <section><div className="page-heading"><div><h1>Expiring Documents</h1><p>Documents with an expiry date in the next 90 days</p></div></div>
    {!documents.length ? <div className="empty">No expiring documents</div> : <div className="document-grid">{documents.map(doc => <article className="document-card" key={doc._id}><h3>{doc.title}</h3><p>{doc.category}</p><strong>{doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : ''}</strong></article>)}</div>}
  </section>;
}
