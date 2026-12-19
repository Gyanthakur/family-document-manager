import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import api from '../../services/api';

export default function ProfileAvatar({ name, imageId, imagePath, className = '', editable = false, onEdit }) {
  const [imageUrl, setImageUrl] = useState('');
  const [viewerOpen, setViewerOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let objectUrl = '';
    setImageUrl('');

    if (imageId) {
      api.get(imagePath, { responseType: 'blob', signal: controller.signal })
        .then(({ data }) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(data);
          setImageUrl(objectUrl);
        })
        .catch(() => {
          if (active && !controller.signal.aborted) setImageUrl('');
        });
    }

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId, imagePath]);

  const label = `${name || 'User'} profile photo`;
  const initials = name?.trim()?.[0]?.toUpperCase() || '?';

  useEffect(() => {
    if (!viewerOpen) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setViewerOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [viewerOpen]);

  return <>
    <button className={`profile-avatar profile-avatar-button ${className}`} type="button" onClick={() => setViewerOpen(true)} aria-label={`View ${label} full size`}>
      {imageUrl ? <img src={imageUrl} alt="" /> : <span className="profile-avatar-fallback">{initials}</span>}
    </button>
    {viewerOpen && <div className="profile-viewer-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) setViewerOpen(false);
    }}>
      <section className="profile-viewer" role="dialog" aria-modal="true" aria-labelledby="profile-viewer-name">
        <button className="profile-viewer-close" type="button" onClick={() => setViewerOpen(false)} aria-label="Close profile photo"><X size={20}/></button>
        <div className="profile-viewer-image">
          {imageUrl ? <img src={imageUrl} alt={label} /> : <span>{initials}</span>}
        </div>
        <h2 id="profile-viewer-name">{name || 'User'}</h2>
        {editable
          ? <button className="primary profile-viewer-edit" type="button" onClick={() => {
            setViewerOpen(false);
            onEdit?.();
          }}><Camera size={17}/> Edit photo</button>
          : <p className="profile-viewer-note">Profile photo</p>}
      </section>
    </div>}
  </>;
}
