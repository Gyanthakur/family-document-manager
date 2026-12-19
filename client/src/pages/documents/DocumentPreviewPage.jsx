import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, Download, FileText, FolderOpen, HardDrive, Share2, Tag, UserRound } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import LoadingIndicator from '../../components/common/LoadingIndicator';

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : 'Not set';
}

function formatFileSize(value) {
  if (!value) return 'Unknown size';
  return value >= 1024 * 1024
    ? `${(value / (1024 * 1024)).toFixed(2)} MB`
    : `${(value / 1024).toFixed(0)} KB`;
}

function getFileName(document) {
  const fileName = document.originalFileName || `${document.title}.${document.fileType === 'pdf' ? 'pdf' : 'jpg'}`;
  return fileName.replace(/[<>:"/\\|?*\x00-\x1F]/g, '-');
}

export default function DocumentPreviewPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const familyScope = searchParams.get('scope') === 'family';
  const [document, setDocument] = useState(null);
  const [fileBlob, setFileBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let objectUrl = '';
    const params = familyScope ? { scope: 'family' } : {};
    setDocument(null);
    setFileBlob(null);
    setPreviewUrl('');
    setLoading(true);
    setLoadError('');

    Promise.all([
      api.get(`/documents/${id}`, { params, signal: controller.signal }),
      api.get(`/documents/${id}/preview`, { params, responseType: 'blob', signal: controller.signal })
    ]).then(([detailResponse, previewResponse]) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(previewResponse.data);
      setDocument(detailResponse.data.document);
      setFileBlob(previewResponse.data);
      setPreviewUrl(objectUrl);
    }).catch(error => {
      if (active) setLoadError(error.response?.data?.message || 'Unable to load this document preview.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [familyScope, id]);

  const download = () => {
    if (!document || !fileBlob) return;
    const fileUrl = URL.createObjectURL(fileBlob);
    const link = window.document.createElement('a');
    link.href = fileUrl;
    link.download = getFileName(document);
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
  };

  const share = async () => {
    if (!document || !fileBlob) return;
    if (typeof navigator.share !== 'function' || typeof File === 'undefined') {
      toast.error('File sharing is not available in this browser. Download the file and attach it in your app.');
      return;
    }

    const file = new File([fileBlob], getFileName(document), { type: document.mimeType });
    try {
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        toast.error('This device cannot share this file type. Download it and attach it in your app.');
        return;
      }
      await navigator.share({ files: [file], title: document.title });
    } catch (error) {
      if (error.name !== 'AbortError') toast.error(error.message || 'Unable to share this document');
    }
  };

  if (loading) return <LoadingIndicator label="Loading document preview..." />;
  if (loadError) return <section className="document-preview-page"><div className="page-heading"><button className="preview-back" onClick={() => navigate(-1)}><ArrowLeft size={17}/> Back</button></div><div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={() => navigate(-1)}>Return to documents</button></div></section>;
  if (!document) return null;

  const isPdf = document.fileType === 'pdf';
  const details = [
    [FolderOpen, 'Category', document.category || 'Uncategorized'],
    [UserRound, 'Family member', document.memberId?.name || 'Unknown'],
    [UserRound, 'Uploaded by', document.uploadedBy?.name || 'Unknown'],
    [HardDrive, 'File size', formatFileSize(document.fileSize)],
    [CalendarDays, 'Uploaded', formatDate(document.createdAt)],
    [CalendarDays, 'Issue date', formatDate(document.issueDate)],
    [CalendarDays, 'Expiry date', formatDate(document.expiryDate)]
  ];

  return (
    <section className="document-preview-page">
      <div className="preview-toolbar">
        <button className="preview-back" onClick={() => navigate(-1)}><ArrowLeft size={17}/> Back</button>
        <div className="preview-actions">
          <button className="preview-action" onClick={download}><Download size={17}/> Download</button>
          <button className="primary" onClick={share}><Share2 size={17}/> Share file</button>
        </div>
      </div>
      <div className="preview-heading">
        <div>
          <span className={`preview-type-badge${isPdf ? ' pdf' : ' image'}`}>{isPdf ? <FileText size={14}/> : <HardDrive size={14}/>} {isPdf ? 'PDF document' : 'Image document'}</span>
          <h1>{document.title}</h1>
          <p>{document.originalFileName}</p>
        </div>
      </div>
      <div className="preview-content-grid">
        <div className={`document-file-preview${isPdf ? ' pdf' : ' image'}`}>
          {isPdf
            ? <iframe title={`Preview of ${document.title}`} src={previewUrl} />
            : <img src={previewUrl} alt={document.title} />}
        </div>
        <aside className="document-details panel">
          <h2>Document details</h2>
          <div className="document-detail-list">
            {details.map(([Icon, label, value]) => <div className="document-detail" key={label}><Icon size={16}/><div><span>{label}</span><strong>{value}</strong></div></div>)}
          </div>
          {document.description && <div className="document-description"><h3>Description</h3><p>{document.description}</p></div>}
          {document.tags?.length > 0 && <div className="document-tags"><h3><Tag size={15}/> Tags</h3><div>{document.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div>}
          <p className="share-privacy-note">Share sends the actual file using your device’s share sheet. No public link is created.</p>
        </aside>
      </div>
    </section>
  );
}
