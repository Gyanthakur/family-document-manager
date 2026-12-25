import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, LoaderCircle, UploadCloud, X, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import CategorySelect from '../../components/common/CategorySelect';
import LoadingIndicator from '../../components/common/LoadingIndicator';
import { DEFAULT_DOCUMENT_CATEGORIES } from '../../constants/documentCategories';

function getUploadProgress(loaded, total) {
  if (!Number.isFinite(loaded) || !Number.isFinite(total) || total <= 0) return null;
  if (loaded <= 0) return 0;
  if (loaded >= total) return 99.9;
  return Math.min(99.9, Math.floor((loaded / total) * 1000) / 10);
}

export default function UploadPage() {
  const [files, setFiles] = useState([]);
  const [members, setMembers] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_DOCUMENT_CATEGORIES);
  const [metadata, setMetadata] = useState({});
  const [progress, setProgress] = useState(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const uploadStartedAt = useRef(0);

  useEffect(() => {
    let active = true;
    const membersRequest = api.get('/family/members').then(({ data }) => {
      if (active) setMembers(data.members);
    }).catch(error => {
      if (active) toast.error(error.response?.data?.message || 'Could not load family members');
    });
    const categoriesRequest = api.get('/categories').then(({ data }) => {
      const familyCategories = (data.categories || []).map(category => category.name);
      if (active) setCategories([...new Set([...DEFAULT_DOCUMENT_CATEGORIES, ...familyCategories])]);
    }).catch(error => {
      if (active) toast.error(error.response?.data?.message || 'Could not load custom categories');
    });
    Promise.all([membersRequest, categoriesRequest]).finally(() => {
      if (active) setLoadingOptions(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!uploading) return undefined;
    const timer = window.setInterval(() => {
      setElapsedMs(Math.round(performance.now() - uploadStartedAt.current));
    }, 50);
    return () => window.clearInterval(timer);
  }, [uploading]);

  const addFiles = list => {
    setUploadComplete(false);
    setProgress(null);
    setFiles(current => [...current, ...Array.from(list)]);
  };
  const removeFile = index => {
    setUploadComplete(false);
    setProgress(null);
    setFiles(current => current.filter((_, i) => i !== index));
    setMetadata(current => Object.fromEntries(
      Object.entries(current).reduce((entries, [key, value]) => {
        const oldIndex = Number(key);
        if (oldIndex < index) entries.push([oldIndex, value]);
        if (oldIndex > index) entries.push([oldIndex - 1, value]);
        return entries;
      }, [])
    ));
  };
  const updateMeta = (index, key, value) => setMetadata(current => ({ ...current, [index]: { ...current[index], [key]: value } }));

  const submit = async e => {
    e.preventDefault();
    if (!files.length) return toast.error('Select at least one file');
    const form = new FormData();
    files.forEach(file => form.append('files', file));
    form.append('metadata', JSON.stringify(files.map((_, i) => metadata[i] || {})));
    uploadStartedAt.current = performance.now();
    setElapsedMs(0);
    setProgress(null);
    setUploadComplete(false);
    setUploading(true);
    let completed = false;
    try {
      const { data } = await api.post('/documents/upload', form, {
        onUploadProgress: event => {
          const percentage = getUploadProgress(event.loaded, event.total);
          if (percentage !== null) setProgress(percentage);
        }
      });
      const failed = data.results.filter(result => !result.success);
      completed = data.results.length === files.length && failed.length === 0;
      if (failed.length) {
        failed.forEach(result => {
          const status = result.httpCode ? ` (HTTP ${result.httpCode})` : '';
          toast.error(`${result.fileName}: ${result.message}${status}`);
        });
      }
      else toast.success(`${data.results.length} file(s) uploaded`);
      if (completed) {
        setProgress(100);
        setUploadComplete(true);
      }
      setFiles(current => current.filter((_, i) => data.results[i]?.success ? false : true));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setElapsedMs(Math.round(performance.now() - uploadStartedAt.current));
      setUploading(false);
      if (!completed) setProgress(null);
    }
  };

  return (
    <section>
      <div className="page-heading"><div><h1>Upload Documents</h1><p>Add multiple images and PDFs at once</p></div></div>
      {loadingOptions && <LoadingIndicator compact label="Loading family members and categories..." />}
      <form onSubmit={submit}>
        <label className="dropzone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files); }}>
          <UploadCloud size={38}/>
          <strong>Drop files here or browse <span className="required-mark" aria-hidden="true">*</span></strong>
          <span>JPG, PNG, WEBP or PDF, up to 25 MB each</span>
          <input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" aria-required="true" onChange={e => addFiles(e.target.files)} />
        </label>
        {files.map((file, i) => <article className="upload-row" key={`${file.name}-${i}`}>
          <div className="upload-file">
            {file.type === 'application/pdf' ? <div className="upload-file-icon"><FileText size={22}/></div> : <img src={URL.createObjectURL(file)} alt="" />}
            <div className="file-info"><strong>{file.name}</strong><span>{(file.size / 1024 / 1024).toFixed(2)} MB</span></div>
          </div>
          <button type="button" className="icon-button upload-remove" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`} title="Remove file"><X size={16}/></button>
          <div className="upload-fields">
            <label className="field-label">Document title
              <input placeholder="Enter a title" value={metadata[i]?.title || ''} onChange={e => updateMeta(i, 'title', e.target.value)} />
            </label>
            <label className="field-label">Category
              <CategorySelect
                label={`Category for ${file.name}`}
                value={metadata[i]?.category || 'Other Documents'}
                options={categories}
                onChange={value => updateMeta(i, 'category', value)}
              />
            </label>
            <label className="field-label">Issue date
              <input type="date" onChange={e => updateMeta(i, 'issueDate', e.target.value)} />
            </label>
            <label className="field-label">Expiry date
              <input type="date" onChange={e => updateMeta(i, 'expiryDate', e.target.value)} />
            </label>
            {members.length > 1 && <label className="field-label">Document owner
              <select value={metadata[i]?.memberId || ''} onChange={e => updateMeta(i, 'memberId', e.target.value)}>
                <option value="">Select owner</option>
                {members.map(member => <option value={member._id} key={member._id}>{member.name}</option>)}
              </select>
            </label>}
          </div>
        </article>)}
        {(uploading || uploadComplete) && <div className="upload-progress-status" role="status" aria-live="off">
          {uploadComplete
            ? <CheckCircle2 size={20} aria-hidden="true"/>
            : <LoaderCircle className="loading-indicator-icon" size={20} aria-hidden="true"/>}
          <div><strong>{uploadComplete ? 'Upload complete' : 'Uploading documents...'}</strong><span>{uploadComplete
            ? `All files uploaded successfully · ${(elapsedMs / 1000).toFixed(3)} s (${elapsedMs} ms)`
            : progress === null
              ? 'Waiting for upload progress'
              : progress >= 99.9
                ? '99.9% uploaded · Waiting for server confirmation'
                : `${progress.toFixed(1)}% uploaded`} {!uploadComplete && `· ${(elapsedMs / 1000).toFixed(3)} s (${elapsedMs} ms)`}</span></div>
        </div>}
        {(uploading || uploadComplete) && <div
          className={`progress${progress === null ? ' progress--indeterminate' : ''}`}
          role="progressbar"
          aria-label="Document upload progress"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress ?? undefined}
        ><span style={progress === null ? undefined : { width: `${progress}%` }}/></div>}
        <button className="primary" disabled={!files.length || uploading}>
          {uploading ? 'Uploading...' : `Upload ${files.length || ''} file(s)`}
        </button>
      </form>
    </section>
  );
}
