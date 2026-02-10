/* SurgiFlow React SPA (CDN React + Babel) */

// Add animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(400px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes scaleIn {
    from { transform: scale(0.9); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
`;
document.head.appendChild(style);

const { useState, useEffect, useMemo } = React;

// Minimal inline SVG icons to match the style
const ICONS = {
  dashboard: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
  ),
  add: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
  ),
  surgeons: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M6 21c0-3.314 2.686-6 6-6s6 2.686 6 6"/></svg>
  ),
  theatres: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2"><path d="M3 7h18v10H3z"/><path d="M8 7V5h8v2"/></svg>
  ),
  equipment: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0A1.65 1.65 0 0 0 9 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .65.26 1.28.73 1.73.45.45 1.08.73 1.73.73H21a2 2 0 1 1 0 4h-.09c-.65 0-1.28.26-1.51 1z"/></svg>
  ),
  deadlock: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2"><path d="M10 2l2 2 2-2"/><path d="M12 4v8"/><circle cx="12" cy="17" r="4"/></svg>
  ),
};

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const time = now.toLocaleString();
  return time;
}

function genIndianMobile() {
  // Common Indian mobile starts with 6-9 and has 10 digits
  const start = ['6','7','8','9'][Math.floor(Math.random()*4)];
  let rest = '';
  for (let i=0;i<9;i++) rest += Math.floor(Math.random()*10);
  return `+91-${start}${rest.slice(0,4)}-${rest.slice(4)}`;
}

function TheatresPage() {
  const [theatres, setTheatres] = useState([]);
  useEffect(() => {
    fetch('/api/theatres').then(r => r.json()).then(setTheatres).catch(() => setTheatres([]));
  }, []);
  return (
    <div className="page">
      <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>{ICONS.theatres()} Theatres</h2>
      <div className="list">
        {theatres.map((t) => (
          <div className="list-item" key={t.code}>
            <div>
              <div style={{ fontWeight: 600 }}>{t.name}</div>
              <div className="subtitle">{t.code}{t.surgeon_name ? ` • ${t.surgeon_name}` : ''}{t.surgeon_code ? ` (${t.surgeon_code})` : ''}{t.surgeon_contact ? ` • ${t.surgeon_contact}` : ''}</div>
            </div>
            <div className={t.available ? 'pill' : 'pill warn'}>{t.available ? 'available' : 'occupied'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Sidebar({ current, onNavigate, open, setOpen }) {
  const items = [
    { key: "dashboard", label: "Dashboard", icon: ICONS.dashboard },
    { key: "add", label: "Add Surgery", icon: ICONS.add },
    { key: "surgeons", label: "Surgeons", icon: ICONS.surgeons },
    { key: "theatres", label: "Theatres", icon: ICONS.theatres },
    { key: "equipment", label: "Equipment", icon: ICONS.equipment },
    { key: "deadlock", label: "Deadlock", icon: ICONS.deadlock },
  ];

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="brand"><span>🏥</span> SurgiFlow</div>
      <div className="subtext">Hospital Management</div>
      <nav className="nav">
        {items.map((it) => (
          <a
            key={it.key}
            href="#"
            className={current === it.key ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(it.key);
              setOpen(false);
            }}
          >
            <span className="icon">{it.icon()}</span>
            <span>{it.label}</span>
          </a>
        ))}
      </nav>
    </aside>
  );
}

function Topbar({ toggleSidebar }) {
  const time = useClock();
  return (
    <div className="topbar">
      <button className="hamburger" onClick={toggleSidebar}>
        ☰ Menu
      </button>
      <div style={{ fontWeight: 600 }}>Intelligent OT & Equipment Management</div>
      <div className="clock">{time}</div>
    </div>
  );
}

function AnimatedValue({ value }) {
  const [anim, setAnim] = useState(false);
  useEffect(() => {
    setAnim(true);
    const id = setTimeout(() => setAnim(false), 800);
    return () => clearTimeout(id);
  }, [value]);
  return <div className={`value ${anim ? "animate" : ""}`}>{value}</div>;
}

function DashboardPage({ surgeries, onDelete }) {
  const totals = useMemo(() => {
    const total = surgeries.length;
    const inUse = surgeries.filter((s) => s.status === "In Use").length;
    const done = surgeries.filter((s) => s.status === "Completed").length;
    const ongoing = total - done;
    // capacity: 4 theatres
    const theatres = ["OT-1", "OT-2", "OT-3", "OT-4"];
    const usedTheatres = new Set(
      surgeries.filter((s) => s.status === "In Use").map((s) => s.theatre)
    );
    const usedCount = Array.from(usedTheatres).filter((t) => theatres.includes(t)).length;
    return { total, inUse, done, ongoing, usedCount, theatres };
  }, [surgeries]);

  return (
    <div className="page">
      <h1 style={{ margin: 0 }}>Dashboard</h1>
      <div className="subtext" style={{ marginBottom: 12 }}>Overview of today's operations</div>

      <div className="cards">
        <div className="card">
          <div className="title">TOTAL SURGERIES</div>
          <AnimatedValue value={totals.total} />
          <div className="meta">Today</div>
        </div>
        <div className="card">
          <div className="title">COMPLETED</div>
          <AnimatedValue value={totals.done} />
          <div className="meta">Completed</div>
        </div>
        <div className="card">
          <div className="title">ONGOING</div>
          <AnimatedValue value={totals.ongoing} />
          <div className="meta">In progress</div>
        </div>
        <div className="card">
          <div className="title">THEATRES IN USE</div>
          <AnimatedValue value={`${totals.usedCount}/${totals.theatres.length}`} />
          <div className="meta">Capacity</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h3>Surgeries</h3>
          <div className="list" style={{ maxHeight: 360, overflowY: 'auto' }}>
            {surgeries.map((s, i) => (
              <div className="list-item" key={i}>
                <div>
                  <div style={{ fontWeight: 600 }}>{s.type}
                    {s.status === 'In Use' ? (
                      <span className="pill warn" style={{ marginLeft: 8 }}>in progress</span>
                    ) : s.status === 'Scheduled' ? (
                      <span className="pill gray" style={{ marginLeft: 8 }}>scheduled</span>
                    ) : (
                      <span className="pill" style={{ marginLeft: 8 }}>completed</span>
                    )}
                  </div>
                  <div className="subtitle">{s.surgeon}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="subtitle">{s.theatre}</div>
                  <div className="subtitle">{s.date} • {s.start_time}–{s.end_time}</div>
                  <div style={{ marginTop: 4 }}>
                    {s.priority === 'Emergency' ? (
                      <span className="pill warn">Emergency</span>
                    ) : (
                      <span className="pill gray">Normal</span>
                    )}
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button className="btn secondary" onClick={() => onDelete && onDelete(s)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>Theatre Status</h3>
          <div className="list">
            {totals.theatres.map((t) => {
              const busy = surgeries.some((s) => s.theatre === t && s.status === 'In Use');
              return (
                <div className="list-item" key={t}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{t}</div>
                    <div className="subtitle">
                      {t === 'OT-1' ? 'Cardiac' : t === 'OT-2' ? 'General' : t === 'OT-3' ? 'Orthopaedic' : 'Emergency'}
                    </div>
                  </div>
                  <div className={busy ? 'pill warn' : 'pill'}>{busy ? 'occupied' : 'available'}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title }) {
  return (
    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 8, marginBottom: 8 }}>
      <h3 style={{ margin: 0, fontSize: 16 }}>{title}</h3>
    </div>
  );
}

function AddSurgeryPage({ onSaved, onConflict, onRetry, showAlert }) {
  const [form, setForm] = useState({
    surgeon: "",
    surgeonId: "",
    patientName: "",
    patientAge: "",
    bloodGroup: "",
    type: "",
    theatre: "",
    equipment: "",
    priority: "",
    date: "",
    startTime: "",
    endTime: "",
  });
  const [lastAttemptedSurgery, setLastAttemptedSurgery] = useState(null);
  const [pendingPayload, setPendingPayload] = useState(null);
  const [surgeons, setSurgeons] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const specializations = React.useMemo(() => {
    const set = new Set();
    (surgeons || []).forEach(s => { if (s.specialization) set.add(s.specialization); });
    return Array.from(set).sort();
  }, [surgeons]);
  useEffect(() => {
    fetch('/api/surgeons').then(r=>r.json()).then(setSurgeons).catch(()=>setSurgeons([]));
    fetch('/api/theatres').then(r=>r.json()).then(setTheatres).catch(()=>setTheatres([]));
    fetch('/api/equipment').then(r=>r.json()).then(setEquipments).catch(()=>setEquipments([]));
  }, []);

  async function submit(e) {
    e.preventDefault();
    
    // Validate required fields
    if (!form.surgeon || !form.type || !form.theatre || !form.date || !form.startTime || !form.endTime) {
      alert('⚠️ Please fill in all required fields:\n- Surgeon\n- Surgery Type\n- Theatre\n- Date\n- Start Time\n- End Time');
      return;
    }
    
    const payload = {
      surgeon_name: form.surgeon,
      surgery_type: form.type,
      operation_theatre_id: form.theatre,
      date: form.date,
      start_time: form.startTime,
      end_time: form.endTime,
      equipment: form.equipment || '',
      priority: form.priority === 'Emergency' ? 'Emergency' : 'Elective',
    };
    console.log('🔍 Submitting surgery:', payload);
    try {
      const res = await fetch('/api/add_surgery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      console.log('📡 Response status:', res.status);
      if (res.status === 201) {
        console.log('✅ Surgery added successfully!');
        const responseData = await res.json().catch(() => ({}));
        console.log('📝 Response data:', responseData);
        // Clear form on success
        setForm({
          surgeon: "",
          surgeonId: "",
          patientName: "",
          patientAge: "",
          bloodGroup: "",
          type: "",
          theatre: "",
          equipment: "",
          priority: "",
          date: "",
          startTime: "",
          endTime: "",
        });
        // Show success message
        if (showAlert) {
          showAlert({
            type: 'success',
            title: 'Success!',
            message: 'Surgery added successfully. Redirecting to dashboard...'
          });
        }
        setTimeout(() => onSaved && onSaved(), 1500);
      } else if (res.status === 409) {
        console.log('⚠️ Conflict detected (409)');
        // Conflict: show popup via parent
        const data = await res.json().catch(() => ({}));
        console.log('🔍 Conflict data:', data);
        // Store payload for retry after resolution
        setPendingPayload(payload);
        // Store the attempted surgery info for conflict display
        const newSurgeryInfo = {
          surgeon_name: payload.surgeon_name,
          surgery_type: payload.surgery_type,
          operation_theatre_id: payload.operation_theatre_id,
          date: payload.date,
          start_time: payload.start_time,
          end_time: payload.end_time,
          priority: payload.priority
        };
        setLastAttemptedSurgery(newSurgeryInfo);
        if (onConflict) onConflict(data && Array.isArray(data.conflicts) ? data.conflicts : null, newSurgeryInfo, async () => {
          // Retry callback - will be called after conflict resolution
          console.log('🔄 Retrying surgery save after conflict resolution...');
          try {
            const retryRes = await fetch('/api/add_surgery', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            console.log('📡 Retry response status:', retryRes.status);
            if (retryRes.status === 201) {
              console.log('✅ Surgery saved successfully after resolution!');
              const retryData = await retryRes.json().catch(() => ({}));
              console.log('📝 Retry response data:', retryData);
              alert('✅ Conflict resolved! Surgery added successfully!');
              setPendingPayload(null);
              setForm({
                surgeon: "", surgeonId: "", patientName: "", patientAge: "",
                bloodGroup: "", type: "", theatre: "", equipment: "",
                priority: "", date: "", startTime: "", endTime: "",
              });
              onSaved && onSaved();
            } else {
              console.error('❌ Retry failed with status:', retryRes.status);
              alert('❌ Failed to add surgery after resolution. Please try again.');
            }
          } catch (err) {
            console.error('❌ Retry error:', err);
            alert('❌ Error adding surgery. Please try again.');
          }
        });
      } else {
        // Other error, keep form values and optionally alert
        const t = await res.json().catch(() => ({}));
        console.error('❌ Add failed with status:', res.status);
        console.error('❌ Error response:', t);
        console.error('❌ Payload that was sent:', payload);
        alert('Add failed: ' + (t.error || res.status));
      }
    } catch (err) {
      console.error('Add failed', err);
      alert('Add failed');
    }
  }

  return (
    <div className="page">
      <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        {ICONS.add()} Add Surgery
      </h2>
      <form className="form" onSubmit={submit}>
        <Section title="Surgeon Details" />
        <div className="row">
          <div className="input">
            <label>Surgeon (ID • Name)</label>
            <select value={form.surgeonId} onChange={(e) => {
              const sid = e.target.value; const s = surgeons.find(x => String(x.id) === String(sid));
              setForm({ ...form, surgeonId: sid, surgeon: s ? s.name : '', type: s && s.specialization ? s.specialization : form.type });
            }} required>
              <option value="">Select surgeon</option>
              {surgeons.map(s => (
                <option key={s.id} value={s.id}>{(s.surgeon_code || s.id)} • {s.name}</option>
              ))}
            </select>
          </div>
          <div className="input">
            <label>Surgeon Name</label>
            <input value={form.surgeon} readOnly placeholder="Auto-filled" />
          </div>
        </div>

        <Section title="Patient Details" />
        <div className="row">
          <div className="input">
            <label>Patient Name</label>
            <input value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} placeholder="e.g. John Smith" />
          </div>
          <div className="input">
            <label>Age</label>
            <input type="number" value={form.patientAge} onChange={(e) => setForm({ ...form, patientAge: e.target.value })} placeholder="e.g. 45" />
          </div>
          <div className="input">
            <label>Blood Group</label>
            <select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
              <option value="">Select</option>
              {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => <option key={b}>{b}</option>)}
            </select>
          </div>
        </div>

        <Section title="Surgery Details" />
        <div className="row">
          <div className="input">
            <label>Type of Surgery</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
              <option value="">Select Type</option>
              {specializations.map(sp => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </select>
          </div>
          <div className="input">
            <label>Operation Theatre</label>
            <select value={form.theatre} onChange={(e) => setForm({ ...form, theatre: e.target.value })} required>
              <option value="">Select Theatre</option>
              {theatres.map(t => (<option key={t.id} value={t.code}>{t.code} — {t.name}</option>))}
            </select>
          </div>
        </div>
        <div className="row">
          <div className="input">
            <label>Equipment Required</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(160px, 1fr))', gap: 8, maxWidth: 480 }}>
              {equipments.map(eq => {
                const selected = (form.equipment ? form.equipment.split(',') : []).includes(eq.name);
                return (
                  <label key={eq.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={(e) => {
                        const set = new Set(form.equipment ? form.equipment.split(',') : []);
                        if (e.target.checked) set.add(eq.name); else set.delete(eq.name);
                        setForm({ ...form, equipment: Array.from(set).join(',') });
                      }}
                    />
                    {eq.name}
                  </label>
                );
              })}
            </div>
            <div className="subtitle" style={{ marginTop: 6 }}>
              Selected: {form.equipment ? form.equipment : 'None'}
            </div>
          </div>
          <div className="input">
            <label>Priority</label>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} required>
              <option value="">Select Priority</option>
              <option>Emergency</option>
              <option>Normal</option>
            </select>
            <div className="subtitle">Normal will be saved as Elective.</div>
          </div>
        </div>
        <div className="row">
          <div className="input">
            <label>Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="input">
            <label>Start Time</label>
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </div>
          <div className="input">
            <label>Finish Time</label>
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
        </div>
        {/* Emergency toggle removed: use Priority instead */}
        <div>
          <button className="btn" type="submit">Save Surgery</button>
        </div>
      </form>
    </div>
  );
}

function SurgeonsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { fetch('/api/surgeons').then(r=>r.json()).then(setRows).catch(()=>setRows([])); }, []);
  return (
    <div className="page">
      <h2 style={{ marginTop: 0 }}>{ICONS.surgeons()} Surgeons</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Surgeon ID</th>
              <th>Name</th>
              <th>Specialty</th>
              <th>Contact</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>{s.surgeon_code || s.id}</td>
                <td>{s.name}</td>
                <td>{s.specialization || '-'}</td>
                <td>{s.contact || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EquipmentPage() {
  const [items, setItems] = useState([]);
  useEffect(() => { fetch('/api/equipment').then(r=>r.json()).then(setItems).catch(()=>setItems([])); }, []);
  return (
    <div className="page">
      <h2 style={{ marginTop: 0 }}>{ICONS.equipment()} Equipment</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id}>
                <td>{e.name}</td>
                <td>
                  {e.in_use_now ? (
                    <span className="pill warn">In Use</span>
                  ) : (
                    <span className="pill">Available</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DeadlockPage({ conflicts, onResolve }) {
  return (
    <div className="page">
      <h2 style={{ marginTop: 0 }}>{ICONS.deadlock()} Deadlock Detection</h2>
      <div className="kpis">
        <div className="card">
          <div className="title">Potential Conflicts</div>
          <div className="value">{conflicts.length}</div>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Theatre</th>
              <th>Date</th>
              <th>A: Surgeon</th>
              <th>A: Type</th>
              <th>A: Time</th>
              <th>B: Surgeon</th>
              <th>B: Type</th>
              <th>B: Time</th>
            </tr>
          </thead>
          <tbody>
            {conflicts.map((c, i) => (
              <tr key={i}>
                <td>{c.a.operation_theatre_id}</td>
                <td>{c.a.date}</td>
                <td>{c.a.surgeon_name}</td>
                <td>{c.a.surgery_type}</td>
                <td>{c.a.start_time}–{c.a.end_time}</td>
                <td>{c.b.surgeon_name}</td>
                <td>{c.b.surgery_type}</td>
                <td>{c.b.start_time}–{c.b.end_time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: 12 }}>
        {conflicts.map((c, i) => (
          <div key={i} style={{ display:'flex', gap: 8, justifyContent:'flex-end', marginBottom: 8 }}>
            <button className="btn secondary" onClick={() => onResolve && onResolve(c.a.id)}>Resolve A → other OT</button>
            <button className="btn" onClick={() => onResolve && onResolve(c.b.id)}>Resolve B → other OT</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [route, setRoute] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [surgeries, setSurgeries] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [showConflictPopup, setShowConflictPopup] = useState(false);
  const [lastConflictHash, setLastConflictHash] = useState("");
  const [customAlert, setCustomAlert] = useState(null); // {title, message, type}
  const [customConfirm, setCustomConfirm] = useState(null); // {title, message, onConfirm, onCancel}
  
  const showAlert = (alert) => {
    setCustomAlert(alert);
    // Auto-dismiss after 4 seconds
    setTimeout(() => setCustomAlert(null), 4000);
  };
  
  const showConfirm = (config) => {
    return new Promise((resolve) => {
      setCustomConfirm({
        ...config,
        onConfirm: () => {
          setCustomConfirm(null);
          resolve(true);
        },
        onCancel: () => {
          setCustomConfirm(null);
          resolve(false);
        }
      });
    });
  };

  const loadSurgeries = React.useCallback(() => {
    console.log('📥 Loading surgeries from API...');
    fetch('/api/surgeries')
      .then(async (r) => {
        if (!r.ok) throw new Error('bad status');
        const data = await r.json();
        console.log('📊 API returned data:', data);
        console.log('📈 Total surgeries from API:', data.length);
        const rows = Array.isArray(data) ? data : [];
        const now = new Date();
        const todayStr = now.toISOString().slice(0,10); // YYYY-MM-DD
        const toTime = (hhmm) => {
          if (!hhmm) return null;
          const [h,m] = String(hhmm).split(':');
          return { h: Number(h), m: Number(m) };
        };
        const mapped = rows.map(r => {
          const dstr = (r.date || '').slice(0,10);
          const st = toTime(r.start_time);
          const et = toTime(r.end_time);
          // Build Date objects for comparisons
          let status = 'Scheduled';
          if (dstr && st && et) {
            const start = new Date(dstr + 'T' + String(st.h).padStart(2,'0') + ':' + String(st.m).padStart(2,'0') + ':00');
            const end = new Date(dstr + 'T' + String(et.h).padStart(2,'0') + ':' + String(et.m).padStart(2,'0') + ':00');
            if (now < start) status = 'Scheduled';
            else if (now >= start && now < end) status = 'In Use';
            else status = 'Completed';
          } else if (dstr) {
            if (dstr < todayStr) status = 'Completed';
            else status = 'Scheduled';
          }
          return {
            id: r.id,
            date: dstr,
            start_time: r.start_time,
            end_time: r.end_time,
            type: r.surgery_type,
            surgeon: r.surgeon_name,
            theatre: r.operation_theatre_id,
            priority: r.priority,
            status,
          };
        });
        console.log('✅ Mapped surgeries:', mapped);
        return mapped;
      })
      .then((data) => {
        console.log('💾 Setting surgeries state with:', data.length, 'items');
        setSurgeries(data);
      })
      .catch((err) => {
        console.error('❌ Error loading surgeries:', err);
        setSurgeries([]);
      });
  }, []);

  useEffect(() => { loadSurgeries(); }, [loadSurgeries]);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const r = await fetch('/api/conflicts');
        if (!r.ok) throw new Error('bad status');
        const data = await r.json();
        if (!alive) return;
        setConflicts(Array.isArray(data) ? data : []);
        const hash = JSON.stringify((Array.isArray(data) ? data : []).map(x => [x.a.id, x.b.id]).flat());
        if (hash !== lastConflictHash && (Array.isArray(data) ? data.length : 0) > 0) {
          setShowConflictPopup(true);
          setLastConflictHash(hash);
        }
      } catch {}
    };
    poll();
    const id = setInterval(poll, 15000);
    return () => { alive = false; clearInterval(id); };
  }, [lastConflictHash]);

  async function resolveConflictFor(surgeryId) {
    console.log('🔧 Resolving conflict for surgery ID:', surgeryId);
    try {
      const res = await fetch(`/api/resolve_surgery/${surgeryId}`, { method: 'POST' });
      console.log('📡 Resolve response status:', res.status);
      if (!res.ok) {
        const t = await res.json().catch(() => ({}));
        console.error('❌ Resolution failed:', t);
        alert(`No alternate OT available (${t.error || res.status})`);
        return;
      }
      console.log('✅ Existing surgery moved to alternate OT');
      await loadSurgeries();
      // Close popup
      setShowConflictPopup(false);
      // Retry adding the new surgery now that conflict is resolved
      if (window.surgiflowRetryCallback) {
        console.log('🔄 Calling retry callback...');
        await window.surgiflowRetryCallback();
        window.surgiflowRetryCallback = null;
      } else {
        console.warn('⚠️ No retry callback found!');
      }
      // refresh conflicts list
      try {
        const r = await fetch('/api/conflicts');
        const data = await r.json();
        setConflicts(Array.isArray(data) ? data : []);
      } catch {}
    } catch (e) {
      console.error('❌ Resolve failed:', e);
    }
  }

  function refreshAfterSave() {
    loadSurgeries();
    // Auto-navigate to dashboard to show the new surgery
    setRoute('dashboard');
  }

  function handleAddConflict(conflictRows, newSurgery, retryCallback) {
    console.log('🚨 handleAddConflict called!');
    console.log('📋 Conflict rows:', conflictRows);
    console.log('🆕 New surgery:', newSurgery);
    if (!Array.isArray(conflictRows)) {
      console.error('❌ conflictRows is not an array!', conflictRows);
      return;
    }
    // Map conflict rows into proper pairs: A = new surgery being added, B = existing conflicting surgery
    const pairs = conflictRows.map((existingConflict) => ({ 
      a: newSurgery,  // The new surgery user is trying to add
      b: existingConflict  // The existing surgery that conflicts
    }));
    console.log('📊 Created pairs:', pairs);
    setConflicts(pairs);
    console.log('✅ Set conflicts state');
    setShowConflictPopup(true);
    console.log('✅ Set showConflictPopup to TRUE');
    // Store retry callback for after resolution
    window.surgiflowRetryCallback = retryCallback;
    console.log('✅ Stored retry callback');
  }

  async function handleDelete(s) {
    try {
      const confirmed = await showConfirm({
        title: '🗑️ Delete Surgery?',
        message: `Are you sure you want to delete "${s.type}" for ${s.surgeon} in ${s.theatre} on ${s.date} ${s.start_time}–${s.end_time}?`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        danger: true
      });
      if (!confirmed) return;
      await fetch(`/delete_surgery/${s.id}`, { method: 'GET' });
      await loadSurgeries();
      showAlert({
        type: 'success',
        title: 'Deleted!',
        message: 'Surgery deleted successfully'
      });
    } catch (e) {
      console.error('Delete failed', e);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to delete surgery'
      });
    }
  }

  return (
    <div className="app">
      <Sidebar
        current={route}
        onNavigate={setRoute}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />
      <div className="content">
        <Topbar toggleSidebar={() => setSidebarOpen((v) => !v)} />
        {route === "dashboard" && <DashboardPage surgeries={surgeries} onDelete={handleDelete} />}
        {route === "add" && <AddSurgeryPage onSaved={refreshAfterSave} onConflict={handleAddConflict} showAlert={showAlert} />}
        {route === "surgeons" && <SurgeonsPage />}
        {route === "theatres" && <TheatresPage />}
        {route === "equipment" && <EquipmentPage />}
        {route === "deadlock" && <DeadlockPage conflicts={conflicts} onResolve={resolveConflictFor} />}
        <div className="footer">© {new Date().getFullYear()} SurgiFlow</div>
      </div>

      {(() => {
        console.log('🔍 Popup render check - showConflictPopup:', showConflictPopup, 'conflicts.length:', conflicts.length);
        return null;
      })()}
      {showConflictPopup && conflicts.length > 0 && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowConflictPopup(false)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 16, minWidth: 420, maxWidth: 720, border: '1px solid var(--border)' }} onClick={(e)=>e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>⚠️ Conflict Detected</div>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 12 }}>
              Your new surgery conflicts with existing surgeries in the same theatre.
            </div>
            <div className="table-wrap" style={{ maxHeight: 300, overflow: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Theatre</th>
                    <th>Date</th>
                    <th>New: Surgeon</th>
                    <th>New: Time</th>
                    <th>Existing: Surgeon</th>
                    <th>Existing: Time</th>
                  </tr>
                </thead>
                <tbody>
                  {conflicts.map((c, i) => (
                    <tr key={i}>
                      <td>{c.a.operation_theatre_id}</td>
                      <td>{c.a.date}</td>
                      <td style={{ background: '#fef3c7', fontWeight: 600 }}>{c.a.surgeon_name}</td>
                      <td style={{ background: '#fef3c7' }}>{c.a.start_time}–{c.a.end_time}</td>
                      <td style={{ background: '#fee2e2', fontWeight: 600 }}>{c.b.surgeon_name}</td>
                      <td style={{ background: '#fee2e2' }}>{c.b.start_time}–{c.b.end_time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 16, padding: 12, background: '#f9fafb', borderRadius: 8 }}>
              <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>Resolution Options:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {conflicts.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, color: '#6b7280', minWidth: 80 }}>Conflict #{i + 1}:</span>
                    <button 
                      className="btn secondary" 
                      onClick={() => setShowConflictPopup(false)}
                      style={{ fontSize: 13 }}
                    >
                      📝 Modify New Surgery Time/Theatre
                    </button>
                    {c.b.id && (
                      <button 
                        className="btn" 
                        onClick={() => resolveConflictFor(c.b.id)}
                        style={{ fontSize: 13 }}
                      >
                        🔄 Move Existing Surgery → Other OT
                      </button>
                    )}
                    <button 
                      className="btn" 
                      onClick={async () => {
                        const confirmed = await showConfirm({
                          title: '⚠️ Force Save?',
                          message: 'This will save the surgery despite the conflict. Both surgeries will be scheduled at overlapping times.',
                          confirmText: 'Force Save',
                          cancelText: 'Cancel',
                          danger: true
                        });
                        if (confirmed) {
                          console.log('⚡ Force saving surgery...');
                          // Get the pending payload and add force flag
                          const forceSave = async () => {
                            try {
                              const payload = {...c.a, force: true};
                              console.log('⚡ Force save payload:', payload);
                              const res = await fetch('/api/add_surgery', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(payload),
                              });
                              console.log('📡 Force save response:', res.status);
                              if (!res.ok) {
                                const errorData = await res.json().catch(() => ({}));
                                console.error('❌ Force save error response:', errorData);
                              }
                              if (res.status === 201) {
                                showAlert({
                                  type: 'success',
                                  title: 'Success!',
                                  message: 'Surgery saved successfully (conflict accepted)!'
                                });
                                setShowConflictPopup(false);
                                loadSurgeries();
                                setTimeout(() => setRoute('dashboard'), 500);
                              } else {
                                showAlert({
                                  type: 'error',
                                  title: 'Error',
                                  message: 'Failed to save surgery'
                                });
                              }
                            } catch (err) {
                              console.error('❌ Force save error:', err);
                              alert('❌ Error saving surgery');
                            }
                          };
                          await forceSave();
                        }
                      }}
                      style={{ fontSize: 13, background: '#f59e0b', borderColor: '#f59e0b' }}
                    >
                      ⚡ Force Save Anyway (Accept Conflict)
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12, gap: 8 }}>
              <button className="btn secondary" onClick={() => setShowConflictPopup(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Alert/Toast */}
      {customAlert && (
        <div style={{ 
          position: 'fixed', 
          top: 20, 
          right: 20, 
          zIndex: 9999,
          minWidth: 320,
          maxWidth: 500,
          background: customAlert.type === 'success' ? '#10b981' : customAlert.type === 'error' ? '#ef4444' : '#3b82f6',
          color: 'white',
          padding: '16px 20px',
          borderRadius: 12,
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          animation: 'slideIn 0.3s ease-out'
        }}>
          <div style={{ fontSize: 24 }}>
            {customAlert.type === 'success' ? '✅' : customAlert.type === 'error' ? '❌' : 'ℹ️'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{customAlert.title}</div>
            <div style={{ fontSize: 14, opacity: 0.95 }}>{customAlert.message}</div>
          </div>
          <button 
            onClick={() => setCustomAlert(null)}
            style={{ 
              background: 'rgba(255,255,255,0.2)', 
              border: 'none', 
              color: 'white', 
              width: 28, 
              height: 28, 
              borderRadius: '50%', 
              cursor: 'pointer',
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >×</button>
        </div>
      )}

      {/* Custom Confirm Dialog */}
      {customConfirm && (
        <div style={{ 
          position: 'fixed', 
          inset: 0, 
          background: 'rgba(0,0,0,0.5)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          zIndex: 10000,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{ 
            background: 'white', 
            borderRadius: 16, 
            padding: 24, 
            minWidth: 400,
            maxWidth: 500,
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            animation: 'scaleIn 0.2s ease-out'
          }}>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              {customConfirm.title}
            </div>
            <div style={{ fontSize: 15, color: '#6b7280', marginBottom: 24, lineHeight: 1.5 }}>
              {customConfirm.message}
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button 
                onClick={customConfirm.onCancel}
                className="btn secondary"
                style={{ minWidth: 100 }}
              >
                {customConfirm.cancelText || 'Cancel'}
              </button>
              <button 
                onClick={customConfirm.onConfirm}
                className="btn"
                style={{ 
                  minWidth: 100,
                  background: customConfirm.danger ? '#ef4444' : '#3b82f6',
                  borderColor: customConfirm.danger ? '#ef4444' : '#3b82f6'
                }}
              >
                {customConfirm.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
