import { LoaderCircle } from 'lucide-react';

export default function LoadingIndicator({ label = 'Loading...', compact = false, fullScreen = false }) {
  const className = [
    'loading-indicator',
    compact && 'loading-indicator-compact',
    fullScreen && 'loading-indicator-fullscreen'
  ].filter(Boolean).join(' ');

  return (
    <div className={className} role="status" aria-live="polite">
      <LoaderCircle className="loading-indicator-icon" size={compact ? 16 : 22} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
