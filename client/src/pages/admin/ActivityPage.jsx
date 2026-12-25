import { useEffect, useState } from 'react';
import api from '../../services/api';
import LoadingIndicator from '../../components/common/LoadingIndicator';

const ACTIVITY_PAGE_SIZE = 20;

export default function ActivityPage() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: ACTIVITY_PAGE_SIZE, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    api.get('/admin/activity-logs', { params: { page, limit: ACTIVITY_PAGE_SIZE }, signal: controller.signal })
      .then(({ data }) => {
        if (active) {
          const pageInfo = data.pagination;
          if (!Array.isArray(data.logs) || !pageInfo ||
            !Number.isInteger(pageInfo.page) || !Number.isInteger(pageInfo.limit) ||
            !Number.isInteger(pageInfo.total) || !Number.isInteger(pageInfo.pages)) {
            throw new Error('The activity log API response is missing pagination data. Restart the server and try again.');
          }
          setLogs(data.logs);
          setPagination(pageInfo);
        }
      })
      .catch(error => {
        if (active) {
          setLogs([]);
          setLoadError(error.response?.data?.message || error.message || 'Unable to load activity logs. Try again.');
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, refreshKey]);
  return <section><div className="page-heading"><h1>Activity Logs</h1></div><div className="panel">
    {loading ? <LoadingIndicator label="Loading activity logs..." /> : loadError ? <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={() => setRefreshKey(value => value + 1)}>Retry</button></div> : logs.length ? <>
      {logs.map((log, index) => <div className="activity-row" key={log._id} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}>
        <strong>{log.action.replaceAll('_', ' ')}</strong>
        <p>{log.description}</p>
        <small>{new Date(log.timestamp).toLocaleString()}</small>
      </div>)}
      {pagination.pages > 1 && <nav className="pagination" aria-label="Activity log pages">
        <span>Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}</span>
        <div>
          <button type="button" className="secondary" onClick={() => setPage(value => value - 1)} disabled={page <= 1}>Previous</button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button type="button" className="secondary" onClick={() => setPage(value => value + 1)} disabled={page >= pagination.pages}>Next</button>
        </div>
      </nav>}
    </> : <div className="empty">No activity yet</div>}
  </div></section>;
}
