export default function AppFooter({ auth = false }) {
  return (
    <footer className={`app-footer${auth ? ' auth-footer' : ''}`}>
      <span className="footer-copy">© {new Date().getFullYear()} Family Vault <span className="footer-separator">·</span> Secure family storage</span>
      <span className="footer-signoff">
        <span className="footer-credit">Built with care by</span>
        <strong className="signature-3d">Gyan Thakur</strong>
      </span>
    </footer>
  );
}
