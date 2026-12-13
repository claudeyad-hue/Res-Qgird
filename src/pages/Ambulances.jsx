import React, { useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import Header from '../components/layout/Header';
import StatCard from '../components/common/StatCard';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../context/AppContext';

const categories = [
  ['government-108', 'Government 108'], ['government-102', 'Government 102'], ['als', 'ALS'], ['bls', 'BLS'], ['private', 'Private providers'], ['hospital-based', 'Hospital based'],
];
const icon = L.divIcon({ className: 'ambulance-map-marker', html: '🚑', iconSize: [32, 32], iconAnchor: [16, 16] });
const display = (value) => value || 'Unknown';
const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : 'Unknown';
const verificationLabel = (value) => ({ 'official-source': 'Official source listing', 'provider-confirmed': 'Provider confirmed', 'directory-listed': 'Directory listing', unverified: 'Unverified' }[value] || value || 'Unverified');

export default function Ambulances() {
  const { ambulances: records, isInitialLoading } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [area, setArea] = useState('');
  const loading = isInitialLoading;

  const shown = useMemo(() => records.filter((record) => {
    if (category !== 'all' && record.category !== category) return false;
    const text = `${record.name} ${record.providerName} ${record.serviceType} ${record.address || ''} ${record.city || ''} ${record.district || ''} ${record.contactNumber || ''}`.toLowerCase();
    const areaText = `${record.address || ''} ${record.city || ''} ${record.district || ''}`.toLowerCase();
    return (!search.trim() || text.includes(search.trim().toLowerCase())) && (!area.trim() || areaText.includes(area.trim().toLowerCase()));
  }), [records, category, search, area]);
  const mapped = shown.filter((record) => record.location?.type === 'Point' && Array.isArray(record.location.coordinates) && ['official-source', 'provider-confirmed'].includes(record.verificationStatus));
  const governmentCount = shown.filter((record) => record.ownership === 'government').length;
  const privateCount = shown.filter((record) => record.ownership === 'private').length;

  return <>
    <Header title="Ambulance Information" subtitle="No source-reviewed provider records are bundled in this local demonstration." />
    <div className="screen-body ambulance-screen">
      <div className="hospital-data-notice" role="note">This demo does not show individual ambulance locations, availability or live vehicle tracking. Use locally verified emergency service directories for real assistance.</div>
      <div className="stat-grid stat-grid-3 ambulance-stats">
        <StatCard value={shown.length} label="Source-backed service records" />
        <StatCard value={mapped.length} label="Mapped provider locations" />
        <StatCard value="Not connected" label="Live vehicle tracking" />
      </div>
      <div className="hospital-filters ambulance-filters" aria-label="Ambulance service filters">
        <label>Search providers<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, service or phone" /></label>
        <label>Area<input type="search" value={area} onChange={(event) => setArea(event.target.value)} placeholder="City or district" /></label>
        <label>Service category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div>
      {loading && <div className="ambulance-empty" role="status">Loading ambulance services…</div>}
      <section className="ambulance-map-section" aria-label="Verified provider map">
        <h2>Provider locations</h2>
        {mapped.length ? <MapContainer className="ambulance-map" center={[mapped[0].location.coordinates[1], mapped[0].location.coordinates[0]]} zoom={12} scrollWheelZoom={false}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {mapped.map((record) => <Marker key={record.id} position={[record.location.coordinates[1], record.location.coordinates[0]]} icon={icon}><Popup><strong>{record.name}</strong><br />{record.providerName}<br />{display(record.address)}<br />{record.contactNumber && <a href={`tel:${record.contactNumber}`}>{record.contactNumber}</a>}<br />{record.verificationStatus}</Popup></Marker>)}
        </MapContainer> : <div className="ambulance-map-empty">No source-verified provider locations match these filters. District service coverage is not shown as a vehicle or provider marker.</div>}
      </section>
      <section aria-label="Ambulance provider listings" className="ambulance-list-section">
        <h2>Service directory</h2>
        {!loading && shown.length === 0 && <div className="ambulance-empty">No source-reviewed ambulance provider records are included in this demo.</div>}
        <div className="ambulance-cards">{shown.map((record) => <article className="ambulance-card" key={record.id}>
          <div className="ambulance-card-top"><div><span className={`ambulance-class ${record.ownership === 'government' ? 'government' : record.ownership === 'private' ? 'private' : ''}`}>{record.ownership || 'unknown'} · {categories.find(([value]) => value === record.category)?.[1] || record.category}</span><h3>{record.name}</h3><p>{record.providerName}</p></div><span className="ambulance-verification">{record.verificationStatus === 'official-source' || record.verificationStatus === 'provider-confirmed' ? '✓ ' : ''}{verificationLabel(record.verificationStatus)}</span></div>
          <dl><dt>Service</dt><dd>{display(record.serviceType)}</dd><dt>Area</dt><dd>{[record.city, record.district, record.state].filter(Boolean).join(', ') || 'Unknown'}</dd><dt>Address</dt><dd>{display(record.address)}</dd><dt>Vehicle / facilities</dt><dd>{record.vehicleType || (record.facilities?.length ? record.facilities.join(', ') : 'Unknown')}</dd><dt>Availability</dt><dd>{record.availabilityStatus || 'Unknown'}</dd><dt>Last verified</dt><dd>{dateLabel(record.lastVerifiedAt)}</dd><dt>Source page updated</dt><dd>{dateLabel(record.sourcePublishedAt)}</dd>{record.publishedFleetCount != null && <><dt>Published district fleet count</dt><dd>{record.publishedFleetCount} (aggregate; not individually mapped)</dd></>}</dl>
          {record.assignedIncidentId && <p>Assigned incident: {record.assignedIncidentId}</p>}
          <div className="ambulance-card-actions">{record.contactNumber ? <a className="ambulance-call" href={`tel:${record.contactNumber}`}>Call {record.contactNumber}</a> : <span className="ambulance-call disabled">Contact unknown</span>}<a href={record.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a></div>
        </article>)}</div>
      </section>
      <div className="ambulance-data-note">Showing {governmentCount} government and {privateCount} private records in the current results. Other provider records will appear after source review; unavailable fields remain Unknown.</div>
    </div>
  </>;
}
