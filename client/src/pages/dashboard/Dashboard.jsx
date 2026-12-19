import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Files, Users, Image, FileText, AlertTriangle, Clock3, Upload } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [documents, setDocuments] = useState([]);
  const [previews, setPreviews] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});
  useEffect(() => {
    const load = user?.role === 'admin'
      ? api.get('/admin/dashboard').then(({ data }) => { setStats(data.stats); setDocuments(data.recentDocuments); })
      : Promise.all([api.get('/documents/stats'), api.get('/documents/family', { params: { scope: 'family', limit: 8 } })]).then(([a, b]) => { setStats(a.data); setDocuments(b.data.documents); });
    load.catch(() => {});
  }, [user]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const objectUrls = [];
    setPreviews({});
    setPreviewErrors({});

    documents.filter(doc => doc.fileType === 'image').forEach(doc => {
      api.get(`/documents/${doc._id}/preview`, {
        params: user?.role === 'admin' ? {} : { scope: 'family' },
        responseType: 'blob',
        signal: controller.signal
      }).then(({ data }) => {
        if (!active) return;
        const url = URL.createObjectURL(data);
        objectUrls.push(url);
        setPreviews(current => ({ ...current, [doc._id]: url }));
      }).catch(() => {
        if (active && !controller.signal.aborted) {
          setPreviewErrors(current => ({ ...current, [doc._id]: true }));
        }
      });
    });

    return () => {
      active = false;
      controller.abort();
      objectUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [documents, user]);
  const cards = [
    [stats.totalDocuments ?? stats.documents ?? 0, 'Total Documents', Files],
    [stats.totalFamilyMembers ?? stats.members ?? 0, 'Family Members', Users],
    [stats.totalImages ?? 0, 'Images', Image],
    [stats.totalPdfs ?? 0, 'PDFs', FileText],
    [stats.expiredDocuments ?? stats.expired ?? 0, 'Expired', AlertTriangle],
    [stats.expiringSoon ?? 0, 'Expiring Soon', Clock3]
  ];
  return (
    <div>
      <div className="welcome">
        <div><h1>Welcome back, {user?.name}</h1><p>Your secure family document vault</p></div>
        <button className="primary" onClick={() => navigate('/upload')}><Upload size={18}/> Quick Upload</button>
      </div>
      <div className="stats-grid">{cards.map(([value, label, Icon]) => <div className="stat-card" key={label}><Icon/><span>{value}</span><p>{label}</p></div>)}</div>
      <div className="admin-feature">
        <div><h2>All Family Documents</h2><p>View and download documents uploaded by every family member.</p></div>
        <button className="primary" onClick={() => navigate(user?.role === 'admin' ? '/admin/all-documents' : '/family-documents')}>View All Documents</button>
      </div>
      <section className="panel"><h2>Recent Documents</h2>
        {documents.length ? <div className="document-grid">{documents.map(doc => {
          const isImage = doc.fileType === 'image';
          const previewUrl = previews[doc._id];
          return <Link to={`/documents/${doc._id}?scope=family`} className={`document-card ${isImage ? 'document-card--image' : 'document-card--pdf'}`} key={doc._id}>
            <div className={`file-icon document-preview document-preview--${isImage ? 'image' : 'pdf'}`}>
              {isImage && previewUrl
                ? <img src={previewUrl} alt={`Preview of ${doc.title}`} />
                : isImage
                  ? <span>{previewErrors[doc._id] ? 'Preview unavailable' : 'Loading preview...'}</span>
                  : <><FileText size={28}/><span>PDF</span></>}
            </div>
            <h3>{doc.title}</h3><p>{doc.category}</p>
          </Link>;
        })}</div> : <div className="empty">No documents uploaded yet</div>}
      </section>
    </div>
  );
}
