import { useCallback, useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import { useApp } from '../context/AppContext';
import authApiService from '../services/authApiService';

const roleOptions = [
  ['admin', 'Administrator'], ['government_authority', 'Government authority'], ['police', 'Police'],
  ['fire_department', 'Fire department'], ['medical', 'Medical team'], ['rescue_team', 'Rescue team'], ['volunteer', 'Volunteer'],
];

export default function AccountRequests() {
  const { user } = useApp();
  const [records, setRecords] = useState([]);
  const [roles, setRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const load = useCallback(async () => {
    try {
      const response = await authApiService.listPendingUsers();
      const pending = Array.isArray(response.data) ? response.data : [];
      setRecords(pending);
      setRoles(Object.fromEntries(pending.map((account) => [account.id, account.requestedRole || 'volunteer'])));
      setError('');
    } catch (reason) { setError(reason.message || 'Could not load account requests.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    if (user?.role !== 'admin') return undefined;
    let active = true;
    authApiService.listPendingUsers().then((response) => {
      if (!active) return;
      const pending = Array.isArray(response.data) ? response.data : [];
      setRecords(pending);
      setRoles(Object.fromEntries(pending.map((account) => [account.id, account.requestedRole || 'volunteer'])));
      setError('');
    }).catch((reason) => {
      if (active) setError(reason.message || 'Could not load account requests.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.role]);

  const review = async (account, approved) => {
    setBusyId(account.id); setError(''); setSuccess('');
    try {
      await authApiService.reviewUser(account.id, approved, roles[account.id]);
      setSuccess(approved ? `Approved ${account.email}.` : `Declined ${account.email}.`);
      await load();
    } catch (reason) { setError(reason.message || 'Could not update this account.'); }
    finally { setBusyId(''); }
  };

  return <><Header title="Account requests" subtitle="Review verified users before granting operational access." /><div className="screen-body">
      {user?.role !== 'admin' ? <div className="form-error" role="alert">Administrator access is required.</div> : <section className="panel crud-panel" aria-label="Pending account requests">
      <div className="crud-panel-header"><h2>Pending requests</h2><button type="button" className="btn-secondary" onClick={() => { setLoading(true); void load(); }} disabled={loading}>Refresh</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}{success && <p className="auth-notice" role="status">{success}</p>}
      {loading ? <p role="status">Loading account requests…</p> : records.length === 0 ? <p>No pending account requests.</p> : <div className="crud-record-list">
        {records.map((account) => <article className="crud-record" key={account.id}>
          <div><h3>{account.name}</h3><p>{account.email} · {account.organization || 'Organization not provided'}</p><p>{account.emailVerified ? 'Email verified' : 'Email not verified'}{account.phone ? ` · ${account.phone}` : ''}</p></div>
          <label className="account-role-select">Role requested<select value={roles[account.id] || 'volunteer'} onChange={(event) => setRoles((current) => ({ ...current, [account.id]: event.target.value }))}>{roleOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <div className="crud-record-actions"><button type="button" className="btn-primary" onClick={() => review(account, true)} disabled={busyId === account.id || !account.emailVerified}>{busyId === account.id ? 'Saving…' : 'Approve'}</button><button type="button" className="btn-secondary" onClick={() => review(account, false)} disabled={busyId === account.id}>{busyId === account.id ? 'Saving…' : 'Decline'}</button></div>
        </article>)}
      </div>}
    </section>}
  </div></>;
}
