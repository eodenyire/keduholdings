'use client';

import { useEffect, useState } from 'react';

export default function RidesDispatchClient({ displayName }) {
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    const response = await fetch('/api/rides/dispatch/staff', { cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setError(result.error || 'Could not load the dispatch queue.');
    else setRequests(result.requests || []);
    setLoading(false);
  }
  useEffect(() => {
    let active = true;
    fetch('/api/rides/dispatch/staff', { cache: 'no-store' }).then(async (response) => {
      const result = await response.json().catch(() => ({}));
      if (!active) return;
      if (!response.ok) setError(result.error || 'Could not load the dispatch queue.');
      else setRequests(result.requests || []);
      setLoading(false);
    }).catch(() => { if (active) { setError('Could not load the dispatch queue.'); setLoading(false); } });
    return () => { active = false; };
  }, []);
  async function update(requestId, status) {
    const response = await fetch('/api/rides/dispatch/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId, status }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setError(result.error || 'Could not update the ride.'); else load();
  }
  return <main style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px', fontFamily: 'system-ui' }}>
    <p style={{ color: '#8a6b2e', letterSpacing: '.08em', fontSize: 12 }}>KEDU RIDES OPERATIONS</p>
    <h1>Dispatch dashboard</h1>
    <p>Signed in as {displayName}. This queue is staff-authenticated; customer browsers never receive dispatch credentials.</p>
    <button type="button" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh queue'}</button>
    {error && <p role="alert" style={{ color: '#a33' }}>{error}</p>}
    <div style={{ display: 'grid', gap: 16, marginTop: 24 }}>
      {requests.length === 0 && !loading && <p>No active live ride requests.</p>}
      {requests.map((ride) => <article key={ride.id} style={{ border: '1px solid #ddd', borderRadius: 12, padding: 18 }}>
        <strong>{ride.request_reference}</strong> · <b>{ride.status}</b>
        <p>{ride.customer_name} · {ride.customer_phone}<br />{ride.origin} → {ride.destination}<br />{ride.ride_mode} · {ride.passengers} passenger(s) · KSh {Number(ride.fare_quote_kes || 0).toLocaleString('en-KE')}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {ride.status === 'requested' && <button type="button" onClick={() => update(ride.id, 'dispatching')}>Start dispatch</button>}
          {['requested', 'dispatching'].includes(ride.status) && <button type="button" onClick={() => update(ride.id, 'cancelled')}>Cancel</button>}
          {ride.status === 'assigned' && <button type="button" onClick={() => update(ride.id, 'en_route')}>Mark driver en route</button>}
          {ride.status === 'en_route' && <button type="button" onClick={() => update(ride.id, 'arrived')}>Mark arrived</button>}
          {ride.status === 'arrived' && <button type="button" onClick={() => update(ride.id, 'in_progress')}>Start trip</button>}
          {ride.status === 'in_progress' && <button type="button" onClick={() => update(ride.id, 'completed')}>Complete trip</button>}
        </div>
      </article>)}
    </div>
  </main>;
}
