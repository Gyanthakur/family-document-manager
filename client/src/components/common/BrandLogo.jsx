import { Files, ShieldCheck } from 'lucide-react';

export default function BrandLogo({ centered = false }) {
  return (
    <div className={`brand brand-lockup${centered ? ' brand-centered' : ''}`} aria-label="Family Vault">
      <span className="brand-mark" aria-hidden="true">
        <ShieldCheck className="brand-shield" size={25} />
        <Files className="brand-files" size={13} />
      </span>
      <span className="brand-copy">
        <strong>Family Vault</strong>
        <small>Private family documents</small>
      </span>
    </div>
  );
}
