import { useEffect, useState } from 'react';
import api from '../../services/api';
import LoadingIndicator from '../../components/common/LoadingIndicator';

export default function ActivityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    api.get('/admin/activity-logs', { signal: controller.signal })
      .then(({ data }) => { if (active) setLogs(data.logs); })
      .catch(error => {
        if (active) setLoadError(error.response?.data?.message || 'Unable to load activity logs. Try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);
  return <section><div className="page-heading"><h1>Activity Logs</h1></div><div className="panel">
    {loading ? <LoadingIndicator label="Loading activity logs..." /> : loadError ? <div className="empty error-state"><p>{loadError}</p><button className="primary" onClick={() => setRefreshKey(value => value + 1)}>Retry</button></div> : logs.length ? logs.map(log => <div className="activity-row" key={log._id}><strong>{log.action.replaceAll('_',' ')}</strong><p>{log.description}</p><small>{new Date(log.timestamp).toLocaleString()}</small></div>) : <div className="empty">No activity yet</div>}
  </div></section>;
}
