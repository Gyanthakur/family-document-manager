import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function ActivityPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => { api.get('/admin/activity-logs').then(({ data }) => setLogs(data.logs)).catch(() => {}); }, []);
  return <section><div className="page-heading"><h1>Activity Logs</h1></div><div className="panel">{logs.length ? logs.map(log => <div className="activity-row" key={log._id}><strong>{log.action.replaceAll('_',' ')}</strong><p>{log.description}</p><small>{new Date(log.timestamp).toLocaleString()}</small></div>) : <div className="empty">No activity yet</div>}</div></section>;
}
