import React, { useState } from 'react';
import Modal from './Modal';

const fields = {
  incidents: [
    ['title', 'Incident title', 'text', true], ['type', 'Type', 'text', true], ['description', 'Description', 'textarea', true],
    ['address', 'Address / location', 'text', true], ['latitude', 'Latitude', 'number', true], ['longitude', 'Longitude', 'number', true],
    ['severity', 'Severity', 'select', true, ['critical', 'high', 'medium', 'low']], ['status', 'Status', 'select', true, ['Reported', 'Verified', 'Assigned', 'Rescue Dispatched', 'In Progress', 'Resolved']],
    ['affectedPeople', 'People affected', 'number'],
  ],
  hospitals: [
    ['hospitalCode', 'Facility code', 'text'], ['name', 'Hospital name', 'text', true], ['category', 'Category', 'text'],
    ['ownership', 'Ownership', 'select', true, ['government', 'private', 'not-published']], ['address', 'Address', 'text'], ['contact', 'Contact', 'text'],
    ['latitude', 'Latitude', 'number'], ['longitude', 'Longitude', 'number'], ['totalBeds', 'Total beds', 'number'], ['availableBeds', 'Available beds', 'number'],
    ['totalICUBeds', 'Total ICU beds', 'number'], ['availableICUBeds', 'Available ICU beds', 'number'], ['emergencyStatus', 'Emergency status', 'select', true, ['unknown', 'accepting', 'limited', 'full', 'diverting']],
    ['verificationStatus', 'Verification status', 'text'], ['sourceUrl', 'Source URL', 'url'],
  ],
  resources: [
    ['resourceCode', 'Resource code', 'text'], ['name', 'Resource name', 'text', true], ['type', 'Type', 'text', true], ['quantity', 'Total quantity', 'number', true],
    ['amount', 'Available quantity', 'number', true], ['unit', 'Unit', 'text'], ['address', 'Location', 'text'], ['latitude', 'Latitude', 'number'], ['longitude', 'Longitude', 'number'],
    ['status', 'Status', 'select', true, ['available', 'low', 'allocated', 'in-transit', 'depleted']],
  ],
  teams: [
    ['teamCode', 'Team code', 'text'], ['name', 'Team name', 'text', true], ['type', 'Team type', 'text', true], ['location', 'Base / location', 'text', true],
    ['availability', 'Status', 'select', true, ['available', 'assigned', 'deployed', 'standby', 'off-duty']], ['contact', 'Contact', 'text'], ['latitude', 'Latitude', 'number'], ['longitude', 'Longitude', 'number'],
  ],
  ambulances: [
    ['recordCode', 'Record code', 'text', true], ['name', 'Service name', 'text', true], ['providerName', 'Provider', 'text', true],
    ['ownership', 'Ownership', 'select', true, ['government', 'private', 'unknown']], ['category', 'Category', 'select', true, ['government-108', 'government-102', 'als', 'bls', 'private', 'hospital-based']],
    ['serviceType', 'Service type', 'text', true], ['contactNumber', 'Contact number', 'text'], ['address', 'Address', 'text'], ['city', 'City', 'text'], ['district', 'District', 'text'],
    ['state', 'State', 'text'], ['latitude', 'Latitude', 'number'], ['longitude', 'Longitude', 'number'], ['availabilityStatus', 'Availability', 'select', true, ['unknown', 'available', 'unavailable']],
    ['verificationStatus', 'Verification', 'select', true, ['unverified', 'official-source', 'provider-confirmed', 'directory-listed']], ['sourceUrl', 'Source URL (HTTPS)', 'url', true],
    ['assignedIncidentId', 'Assigned incident code (optional)', 'text'],
  ],
};

const aliases = {
  incidents: { address: 'address', affectedPeople: 'affectedPeople' },
  hospitals: { hospitalCode: 'id', totalBeds: 'totalBeds', availableBeds: 'availableBeds', totalICUBeds: 'totalICUBeds', availableICUBeds: 'availableICUBeds' },
  resources: { resourceCode: 'id', address: 'location', amount: 'amount' },
  teams: { teamCode: 'id', location: 'location', availability: 'availability' },
  ambulances: { recordCode: 'id' },
};

function initialValues(entity, record) {
  return Object.fromEntries(fields[entity].map(([key]) => {
    const source = aliases[entity]?.[key] || key;
    let value = record?.[source] ?? '';
    if (entity === 'ambulances' && key === 'assignedIncidentId') value = record?.assignedIncidentId || '';
    if (key === 'latitude' || key === 'longitude') value = record?.[key] ?? '';
    return [key, value];
  }));
}

export default function RecordEditorModal({ entity, record = null, open, onClose, onSave }) {
  const [values, setValues] = useState(() => initialValues(entity, record));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editing = Boolean(record);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {};
    for (const [key, value] of Object.entries(values)) {
      if (value === '') continue;
      payload[key] = ['latitude', 'longitude', 'quantity', 'amount', 'affectedPeople', 'totalBeds', 'availableBeds', 'totalICUBeds', 'availableICUBeds'].includes(key) ? Number(value) : String(value).trim();
    }
    if (entity === 'ambulances' && editing && values.assignedIncidentId === '') payload.assignedIncidentId = null;
    try {
      await onSave(payload);
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not save this record.');
    } finally { setSaving(false); }
  };

  return <Modal isOpen={open} onClose={() => { if (!saving) onClose(); }} title={`${editing ? 'Edit' : 'Add'} ${entity.slice(0, -1)}`}>
    <form onSubmit={submit} className="crud-form">
      <p className="muted-copy">Demo changes are saved in this browser only. They do not update an operational system.</p>
      <div className="crud-form-grid">
        {fields[entity].map(([key, label, type, required, options]) => <label className={type === 'textarea' ? 'crud-wide' : ''} key={key} htmlFor={`crud-${entity}-${key}`}>
          {label}
          {type === 'select' ? <select id={`crud-${entity}-${key}`} value={values[key]} required={required} disabled={saving} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}>
            <option value="">Choose…</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}
          </select> : type === 'textarea' ? <textarea id={`crud-${entity}-${key}`} value={values[key]} required={required} maxLength={1000} disabled={saving} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} /> :
            <input id={`crud-${entity}-${key}`} type={type} value={values[key]} required={required} maxLength={key === 'description' ? 1000 : 300} step={type === 'number' ? 'any' : undefined} disabled={saving || (editing && ['hospitalCode', 'resourceCode', 'teamCode', 'recordCode'].includes(key))} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} />}
        </label>)}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create record'}</button>
      </div>
    </form>
  </Modal>;
}
