import { Link } from 'react-router-dom';
import { FileText, FolderOpen, Image, LogIn, Share2, Tags, UploadCloud, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const flow = [
  [LogIn, 'Sign in or join', 'Create a family vault or join with its invite code.'],
  [UploadCloud, 'Upload files', 'Add JPG, PNG, WEBP, or PDF files up to 25 MB each.'],
  [Tags, 'Organize', 'Add a title, category, issue date, expiry date, and owner.'],
  [FolderOpen, 'Find and preview', 'Search your documents or browse the family collection.'],
  [Share2, 'Use your file', 'Preview, download, or share the actual file from your device.']
];

export default function HowToUsePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <section className="how-to-page">
      <div className="page-heading">
        <div><h1>How to Use Your Family Vault</h1><p>A step-by-step guide to storing, finding, and sharing family documents.</p></div>
      </div>

      <div className="guide-flow" aria-label="Family vault workflow">
        {flow.map(([Icon, title, description], index) => <div className="guide-flow-step" key={title} style={{ animationDelay: `${index * 100}ms` }}>
          <div className="guide-flow-icon"><Icon size={21}/><span>{index + 1}</span></div>
          <strong>{title}</strong>
          <p>{description}</p>
        </div>)}
      </div>
      <div className="guide-flow-branches">
        <span>Family member: view shared family documents</span>
        <span>Administrator: manage members and review activity</span>
      </div>

      <div className="guide-section">
        <div className="guide-section-heading"><span>01</span><div><h2>Get started</h2><p>Sign in or create your family vault.</p></div></div>
        <div className="guide-card-grid">
          <article className="guide-card"><h3>Create an account</h3><ol><li>Open the register page and enter your name, email, and password.</li><li>To create a new family, enter a family name.</li><li>To join an existing family, enter its invite code instead.</li><li>Sign in with your email and password when you return.</li></ol></article>
          <article className="guide-card"><h3>Know your dashboard</h3><ol><li>Review document totals, family members, images, PDFs, and expiry reminders.</li><li>Use <strong>Quick Upload</strong> to add documents.</li><li>Open a recent document card to view its preview and details.</li><li>Choose <strong>View All Documents</strong> to browse family uploads.</li></ol></article>
        </div>
      </div>

      <div className="guide-section">
        <div className="guide-section-heading"><span>02</span><div><h2>Add and organize documents</h2><p>Keep useful details with every upload.</p></div></div>
        <article className="guide-card guide-card-wide">
          <ol className="guide-numbered-list">
            <li><strong>Choose files:</strong> open Upload Documents, then browse or drag files into the upload area. Supported formats are JPG, PNG, WEBP, and PDF; each file can be up to 25 MB.</li>
            <li><strong>Enter details:</strong> set a document title and category. Issue and expiry dates are optional but help with reminders.</li>
            <li><strong>Choose an owner:</strong> administrators can assign an upload to a family member when the owner selector is available.</li>
            <li><strong>Upload:</strong> submit the selected files. The page reports successful uploads and any files that need attention.</li>
            <li><strong>Organize:</strong> visit Categories to add family-specific categories. Existing categories remain available when uploading.</li>
          </ol>
          <Link className="guide-link" to="/upload"><UploadCloud size={16}/> Go to Upload Documents</Link>
        </article>
      </div>

      <div className="guide-section">
        <div className="guide-section-heading"><span>03</span><div><h2>Find, preview, and share</h2><p>Open a file to see its preview and saved information.</p></div></div>
        <div className="guide-card-grid">
          <article className="guide-card"><h3>Find a document</h3><ol><li>Use My Documents for files assigned to you.</li><li>Use All Family Documents to browse files shared across your family.</li><li>Search by title, file name, category, or tags.</li><li>Open a document card or select its view action to see the full preview.</li></ol><Link className="guide-link" to="/family-documents"><FolderOpen size={16}/> Browse family documents</Link></article>
          <article className="guide-card"><h3>Preview and use a file</h3><ol><li>Check the image or PDF preview and the owner, uploader, category, size, dates, description, and tags.</li><li>Select Download to save a copy to your device.</li><li>Select Share file to send the actual file through your device’s share sheet.</li><li>Choose WhatsApp or another compatible app from that sheet. The receiving app decides which formats it accepts.</li></ol><p className="guide-note">Sharing does not create a public link. If your browser or device cannot share files, download the file and attach it in the app yourself.</p></article>
        </div>
      </div>

      <div className="guide-section">
        <div className="guide-section-heading"><span>04</span><div><h2>Family tools and reminders</h2><p>Keep your family information current and documents easy to manage.</p></div></div>
        <div className="guide-card-grid">
          <article className="guide-card"><h3>Profile and family settings</h3><ol><li>In Settings → Profile details, add, change, or remove your JPG, PNG, or WEBP profile photo (up to 5 MB), and update your name, phone number, and relationship.</li><li>Copy the family invite code from Family details to invite someone to register.</li><li>Only the family administrator can change the family name.</li></ol></article>
          <article className="guide-card"><h3>Expiring documents</h3><ol><li>Set an expiry date when uploading a document.</li><li>Open Expiring Documents to review files due to expire in the next 90 days.</li><li>Open the document to check its details and download a copy if needed.</li></ol></article>
        </div>
      </div>

      {isAdmin && <div className="guide-section">
        <div className="guide-section-heading"><span>05</span><div><h2>Administrator tools</h2><p>Additional controls for managing this family vault.</p></div></div>
        <div className="guide-card-grid">
          <article className="guide-card"><h3><Users size={17}/> Family members</h3><ol><li>Open Family Members to add a member with their name, email, phone, and relationship.</li><li>Members join the vault using the invite code in Settings.</li><li>Assign uploaded documents to the correct member when needed.</li></ol></article>
          <article className="guide-card"><h3><FileText size={17}/> Activity logs</h3><ol><li>Open Activity Logs to review recorded document and account activity.</li><li>Use All Family Documents to review documents uploaded by each member.</li><li>Delete documents only when appropriate; deletion permanently removes the file.</li></ol></article>
        </div>
      </div>}

      <div className="guide-footer"><Image size={20}/><p>Tip: add clear titles and expiry dates when uploading so family members can find important documents quickly.</p></div>
    </section>
  );
}
