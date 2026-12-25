import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Files, Users, Image, FileText, AlertTriangle, Clock3, Upload, LoaderCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingIndicator from '../../components/common/LoadingIndicator';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [documents, setDocuments] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [documentsError, setDocumentsError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [documentsRefreshKey, setDocumentsRefreshKey] = useState(0);
  const [nextPage, setNextPage] = useState(2);
  const [hasMore, setHasMore] = useState(false);
  const [selectedFileType, setSelectedFileType] = useState('');
  const [documentPage, setDocumentPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, pages: 0 });
  const [previews, setPreviews] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setStatsLoading(true);
    setStatsError('');
    const request = user?.role === 'admin'
      ? api.get('/admin/dashboard', { signal: controller.signal })
      : api.get('/documents/stats', { signal: controller.signal });
    request.then(({ data }) => {
      if (active) setStats(user?.role === 'admin' ? data.stats : data);
    }).catch(error => {
      if (active) setStatsError(error.response?.data?.message || 'Unable to load the dashboard. Try again.');
    }).finally(() => {
      if (active) setStatsLoading(false);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [user, refreshKey]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const fileType = ['image', 'pdf'].includes(selectedFileType) ? selectedFileType : '';
    const page = selectedFileType === 'all' ? documentPage : 1;
    const path = user?.role === 'admin' ? '/admin/all-documents' : '/documents/family';
    setDocumentsLoading(true);
    setDocumentsError('');
    setLoadMoreError('');
    api.get(path, {
      params: { scope: 'family', page, limit: 8, ...(fileType ? { fileType } : {}) },
      signal: controller.signal
    }).then(({ data }) => {
      if (active) {
        setDocuments(data.documents);
        setPagination(data.pagination);
        setHasMore(data.pagination.page < data.pagination.pages);
        setNextPage(data.pagination.page + 1);
      }
    }).catch(error => {
      if (active) setDocumentsError(error.response?.data?.message || 'Unable to load documents. Try again.');
    }).finally(() => {
      if (active) setDocumentsLoading(false);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [user, refreshKey, documentsRefreshKey, selectedFileType, documentPage]);
  const showMoreDocuments = async () => {
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const { data } = await api.get(
        user?.role === 'admin' ? '/admin/all-documents' : '/documents/family',
        { params: { page: nextPage, limit: 8, ...(user?.role === 'admin' ? {} : { scope: 'family' }), ...(['image', 'pdf'].includes(selectedFileType) ? { fileType: selectedFileType } : {}) } }
      );
      setDocuments(current => [...current, ...data.documents]);
      setHasMore(data.pagination.page < data.pagination.pages);
      setNextPage(data.pagination.page + 1);
    } catch (error) {
      setLoadMoreError(error.response?.data?.message || 'Unable to load more documents. Try again.');
    } finally {
      setLoadingMore(false);
    }
  };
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
    [stats.totalDocuments ?? stats.documents ?? 0, 'Total Documents', Files, 'all'],
    [stats.totalFamilyMembers ?? stats.members ?? 0, 'Family Members', Users, null, '/family-members'],
    [stats.totalImages ?? 0, 'Images', Image, 'image'],
    [stats.totalPdfs ?? 0, 'PDFs', FileText, 'pdf'],
    [stats.expiredDocuments ?? stats.expired ?? 0, 'Expired', AlertTriangle, null, '/expired'],
    [stats.expiringSoon ?? 0, 'Expiring Soon', Clock3, null, '/expiring']
  ];
  if (statsLoading) return <LoadingIndicator label="Loading dashboard..." />;
  if (statsError) return <div className="empty error-state"><p>{statsError}</p><button className="primary" onClick={() => setRefreshKey(value => value + 1)}>Retry</button></div>;

  return (
    <div>
      <div className="welcome">
        <div><h1>Welcome back, {user?.name}</h1><p>Your secure family document vault</p></div>
        <button className="primary" onClick={() => navigate('/upload')}><Upload size={18}/> Quick Upload</button>
      </div>
      <div className="stats-grid">{cards.map(([value, label, Icon, fileType, destination]) => {
        const cardContent = <><Icon/><span>{value}</span><p>{label}</p></>;
        if (fileType) {
          return <button
            type="button"
            className={`stat-card stat-card--filter${selectedFileType === fileType ? ' stat-card--selected' : ''}`}
            aria-pressed={selectedFileType === fileType}
            disabled={loadingMore}
            onClick={() => {
              setDocumentPage(1);
              setSelectedFileType(current => current === fileType ? '' : fileType);
            }}
            key={label}
          >{cardContent}</button>
        }
        return destination
          ? <Link className="stat-card stat-card--link" to={destination} key={label}>{cardContent}</Link>
          : <div className="stat-card" key={label}>{cardContent}</div>;
      })}</div>
      <div className="admin-feature">
        <div><h2>All Family Documents</h2><p>View and download documents uploaded by every family member.</p></div>
        <button className="primary" onClick={() => navigate(user?.role === 'admin' ? '/admin/all-documents' : '/family-documents')}>View All Documents</button>
      </div>
      <section className="panel"><h2>{selectedFileType === 'all' ? 'All Documents' : selectedFileType ? `${selectedFileType === 'pdf' ? 'PDF' : 'Image'} Documents` : 'Recent Documents'}</h2>
        {documentsLoading ? <LoadingIndicator label={selectedFileType === 'all' ? 'Loading all documents...' : 'Loading documents...'} /> : documentsError
          ? <div className="empty error-state"><p>{documentsError}</p><button className="primary" onClick={() => setDocumentsRefreshKey(value => value + 1)}>Retry</button></div>
          : documents.length ? <div className="document-grid">{documents.map(doc => {
          const isImage = doc.fileType === 'image';
          const previewUrl = previews[doc._id];
          return <Link to={`/documents/${doc._id}?scope=family`} className={`document-card ${isImage ? 'document-card--image' : 'document-card--pdf'}`} key={doc._id}>
            <div className={`file-icon document-preview document-preview--${isImage ? 'image' : 'pdf'}`}>
              {isImage && previewUrl
                ? <img src={previewUrl} alt={`Preview of ${doc.title}`} />
                : isImage
                  ? previewErrors[doc._id]
                    ? <span>Preview unavailable</span>
                    : <span className="document-preview-loading"><LoaderCircle className="loading-indicator-icon" size={16}/> Loading preview...</span>
                  : <><FileText size={28}/><span>PDF</span></>}
            </div>
            <h3>{doc.title}</h3><p>{doc.category}</p>
          </Link>;
        })}</div> : <div className="empty">{selectedFileType === 'pdf' ? 'No PDF documents uploaded yet' : selectedFileType === 'image' ? 'No image documents uploaded yet' : 'No documents uploaded yet'}</div>}
        {!documentsLoading && !documentsError && selectedFileType === 'all' && pagination.pages > 1 && <nav className="pagination" aria-label="Dashboard document pages">
          <span>Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}</span>
          <div>
            <button type="button" className="secondary" onClick={() => setDocumentPage(page => page - 1)} disabled={documentPage <= 1}>Previous</button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button type="button" className="secondary" onClick={() => setDocumentPage(page => page + 1)} disabled={documentPage >= pagination.pages}>Next</button>
          </div>
        </nav>}
        {!documentsLoading && !documentsError && selectedFileType !== 'all' && hasMore && <div className="show-more-documents">
          {loadMoreError && <p className="error-message" role="alert">{loadMoreError}</p>}
          <button className="primary" onClick={showMoreDocuments} disabled={loadingMore}>
            {loadingMore ? 'Loading...' : 'Show more'}
          </button>
        </div>}
      </section>
    </div>
  );
}
