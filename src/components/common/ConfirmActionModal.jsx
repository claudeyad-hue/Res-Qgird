import React, { useState } from 'react';
import Modal from './Modal';

export default function ConfirmActionModal({ open, title, message, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true); setError('');
    try { await onConfirm(); onCancel(); }
    catch (actionError) { setError(actionError.message || 'The action failed.'); }
    finally { setBusy(false); }
  };
  return <Modal isOpen={open} onClose={() => { if (!busy) onCancel(); }} title={title}>
    <p>{message}</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions">
      <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
      <button type="button" className="btn-danger" onClick={confirm} disabled={busy}>{busy ? 'Deleting…' : 'Delete record'}</button>
    </div>
  </Modal>;
}
