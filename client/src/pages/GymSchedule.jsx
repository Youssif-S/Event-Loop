import React, { useEffect, useMemo, useState } from 'react';

const pad2 = (n) => String(n).padStart(2, '0');
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

export default function GymSchedule() {
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth() + 1); // 1-12
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const title = useMemo(() => {
    const d = new Date(currentYear, currentMonth - 1, 1);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [currentMonth, currentYear]);

  const grouped = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => {
      const ad = new Date(a.date), bd = new Date(b.date);
      if (ad - bd !== 0) return ad - bd;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
    return sorted.reduce((acc, s) => {
      const key = new Date(s.date).toISOString().slice(0, 10);
      (acc[key] ||= []).push(s);
      return acc;
    }, {});
  }, [sessions]);

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const res = await fetch(`/api/sessions?month=${currentMonth}&year=${currentYear}`);
      if (!res.ok) throw new Error((await res.text()) || 'Failed to fetch');
      const data = await res.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [currentMonth, currentYear]);

  const prevMonth = () => {
    let m = currentMonth - 1, y = currentYear;
    if (m < 1) { m = 12; y -= 1; }
    setCurrentMonth(m); setCurrentYear(y);
  };
  const nextMonth = () => {
    let m = currentMonth + 1, y = currentYear;
    if (m > 12) { m = 1; y += 1; }
    setCurrentMonth(m); setCurrentYear(y);
  };

  return (
    <div style={{ maxWidth: 1100, margin: '24px auto', padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Gym Schedule</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={prevMonth}>Prev</button>
          <div style={{ fontWeight: 600 }}>{title}</div>
          <button onClick={nextMonth}>Next</button>
        </div>
      </div>

      {loading && <div style={{ background: '#fff', padding: 16, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>Loading sessions...</div>}
      {!loading && err && <div style={{ background: '#fff1f2', padding: 16, borderRadius: 12, border: '1px solid #fecaca', color: '#991b1b' }}>{err}</div>}
      {!loading && !err && sessions.length === 0 && <div style={{ color: '#475569' }}>No sessions scheduled this month.</div>}

      {!loading && !err && sessions.length > 0 && (
        <div className="sessions" style={{ display: 'grid', gap: 12 }}>
          {Object.keys(grouped).map((dateKey) => (
            <div key={dateKey} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontWeight: 700 }}>{fmtDate(dateKey)}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{grouped[dateKey].length} session(s)</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {grouped[dateKey].map((s) => (
                  <div key={s._id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{s.name}</strong>
                      <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 999, background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>{s.type}</span>
                    </div>
                    <div style={{ marginTop: 6, color: '#334155', fontSize: 14 }}>{s.startTime} - {s.endTime}</div>
                    <div style={{ marginTop: 6, color: '#64748b', fontSize: 12 }}>
                      Booked: {Array.isArray(s.bookings) ? s.bookings.length : 0}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
