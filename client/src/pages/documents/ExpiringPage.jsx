import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, LoaderCircle } from 'lucide-react';
import api from '../../services/api';
import LoadingIndicator from '../../components/common/LoadingIndicator';

export default function ExpiringPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [previews, setPreviews] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    const load = async () => {
      try {
        let response;
        try {
          response = await api.get('/admin/expiring-documents', { signal: controller.signal });
        } catch (error) {
          if (controller.signal.aborted) throw error;
          response = await api.get('/documents?expiry=soon', { signal: controller.signal });
        }
        if (active) setDocuments(response.data.documents);
      } catch (error) {
        if (active) setLoadError(error.response?.data?.message || 'Unable to load expiring documents. Try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const objectUrls = [];
    setPreviews({});
    setPreviewErrors({});

    documents.filter(doc => doc.fileType === 'image').forEach(doc => {
      api.get(`/documents/${doc._id}/preview`, {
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
  }, [documents]);
  let content;
  if (loading) {
    content = <LoadingIndicator label="Loading expiring documents..." />;
  } else if (loadError) {
    content = <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={() => setRefreshKey(value => value + 1)}>Retry</button></div>;
  } else if (!documents.length) {
    content = <div className="empty">No expiring documents</div>;
  } else {
    content = <div className="document-grid">{documents.map(doc => {
      const isImage = doc.fileType === 'image';
      const previewUrl = previews[doc._id];
      return <Link className={`document-card ${isImage ? 'document-card--image' : 'document-card--pdf'}`} to={`/documents/${doc._id}`} key={doc._id}>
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
        <strong>{doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : ''}</strong>
      </Link>;
    })}</div>;
  }
  return <section><div className="page-heading"><div><h1>Expiring Documents</h1><p>Documents with an expiry date in the next 90 days</p></div></div>{content}</section>;
}
