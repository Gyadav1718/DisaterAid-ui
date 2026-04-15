import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

// ═════════════════════════════════════════════════════════════════════════════
// SHARED UTILITIES  (same as Reports.jsx)
// ═════════════════════════════════════════════════════════════════════════════

function useSortable(data) {
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const toggleSort = col => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };
  const sorted = [...data].sort((a, b) => {
    if (!sortCol) return 0;
    const va = a[sortCol] ?? ''; const vb = b[sortCol] ?? '';
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });
  const arrow = col => {
    if (sortCol !== col) return <span style={styles.arrowBoth}>⇅</span>;
    return sortDir === 'asc' ? <span style={styles.arrowActive}>↑</span> : <span style={styles.arrowActive}>↓</span>;
  };
  return { sorted, toggleSort, arrow };
}

function Th({ col, label, toggleSort, arrow }) {
  return <th style={styles.th} onClick={() => toggleSort(col)}>{label} {arrow(col)}</th>;
}

function SimpleTable({ children }) {
  return <div style={styles.tableWrap}><table style={styles.table}>{children}</table></div>;
}

function TabBtn({ id, label, current, onClick }) {
  const active = id === current;
  return (
    <button onClick={() => onClick(id)} style={{ ...styles.tabBtn, ...(active ? styles.tabBtnActive : {}) }}>
      {label}
    </button>
  );
}

function BarChart({ data, valueKey, labelKey, color }) {
  if (!data || data.length === 0) return <p style={{ color: '#888' }}>No data</p>;
  const max = Math.max(...data.map(d => Number(d[valueKey]) || 0));
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', height: 160, padding: '8px 0', flexWrap: 'wrap' }}>
      {data.map((d, i) => {
        const h = max > 0 ? Math.max((Number(d[valueKey]) / max) * 130, 4) : 4;
        return (
          <div key={i} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 11, color: '#555' }}>{d[valueKey]}</span>
            <div style={{ width: 36, height: h, background: color, border: '1px solid #999' }} />
            <span style={{ fontSize: 11, color: '#333', maxWidth: 50, wordBreak: 'break-word' }}>{d[labelKey]}</span>
          </div>
        );
      })}
    </div>
  );
}

function EmptyRow({ cols, msg }) {
  return <tr><td colSpan={cols} style={{ textAlign: 'center', color: '#888', padding: 30 }}>{msg || 'No records found.'}</td></tr>;
}


// ═════════════════════════════════════════════════════════════════════════════
// DASHBOARD
// ═════════════════════════════════════════════════════════════════════════════

export function Dashboard() {
  const [stats, setStats]     = useState(null);
  const [shelters, setShelters] = useState([]);

  useEffect(() => {
    axios.get(`${API}/reports/dashboard`).then(r => setStats(r.data)).catch(console.error);
    axios.get(`${API}/shelters`).then(r => setShelters(r.data)).catch(console.error);
  }, []);

  const occColor = pct =>
    pct >= 90 ? '#cc0000' : pct >= 70 ? '#cc7700' : pct >= 40 ? '#007700' : '#0055aa';

  const statCards = stats ? [
    { label: 'Total Victims',    value: stats.total_victims,     sub: 'Registered in system' },
    { label: 'Critical Cases',   value: stats.critical_victims,  sub: 'Need urgent care',    color: '#cc0000' },
    { label: 'Shelters',         value: stats.total_shelters,    sub: 'Active locations' },
    { label: 'Rescue Teams',     value: stats.total_teams,       sub: 'Deployed units' },
    { label: 'Low Stock Items',  value: stats.low_stock_items,   sub: 'Need restocking',     color: '#cc7700' },
    { label: 'Total Distributed',value: stats.total_distributed, sub: 'Units sent out' },
  ] : [];

  const { sorted, toggleSort, arrow } = useSortable(shelters);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Operations Dashboard</h2>
        <p style={styles.subtitle}>Real-time overview of disaster relief operations</p>
      </div>

      {/* Stat cards */}
      <div style={styles.statGrid}>
        {statCards.map((c, i) => (
          <div key={i} style={styles.statCard}>
            <div style={{ fontSize: 12, color: '#555', marginBottom: 4 }}>{c.label}</div>
            <div style={{ fontSize: 28, fontWeight: 'bold', color: c.color || '#222' }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Shelter occupancy table */}
      <div style={styles.card}>
        <div style={{ padding: '10px 14px', borderBottom: '1px solid #ddd', fontWeight: 'bold', fontSize: 14 }}>
          Shelter Occupancy
        </div>
        <SimpleTable>
          <thead>
            <tr>
              <Th col="shelter_name"    label="Shelter"   toggleSort={toggleSort} arrow={arrow} />
              <Th col="location"        label="Location"  toggleSort={toggleSort} arrow={arrow} />
              <Th col="team_name"       label="Team"      toggleSort={toggleSort} arrow={arrow} />
              <Th col="occupancy_pct"   label="Occupancy" toggleSort={toggleSort} arrow={arrow} />
              <Th col="status"          label="Status"    toggleSort={toggleSort} arrow={arrow} />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <EmptyRow cols={5} />}
            {sorted.map((s, i) => (
              <tr key={s.shelter_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                <td style={styles.td}><strong>{s.shelter_name}</strong></td>
                <td style={{ ...styles.td, color: '#666' }}>{s.location}</td>
                <td style={styles.td}>{s.team_name || '—'}</td>
                <td style={styles.td}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 100, height: 8, background: '#e0e0e0', border: '1px solid #ccc' }}>
                      <div style={{ width: `${Math.min(s.occupancy_pct, 100)}%`, height: '100%', background: occColor(s.occupancy_pct) }} />
                    </div>
                    <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{s.current_occupancy}/{s.total_capacity}</span>
                  </div>
                </td>
                <td style={styles.td}>
                  <span style={{ ...styles.badge, background: s.status === 'Active' ? '#d4edda' : '#f8d7da', color: s.status === 'Active' ? '#155724' : '#721c24' }}>
                    {s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </SimpleTable>
      </div>
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// VICTIMS
// ═════════════════════════════════════════════════════════════════════════════

const emptyVictim = { full_name: '', age: '', gender: 'Male', health_status: 'Stable', contact: '', shelter_id: '' };

export function Victims() {
  const [victims, setVictims]   = useState([]);
  const [shelters, setShelters] = useState([]);
  const [search, setSearch]     = useState('');
  const [health, setHealth]     = useState('');
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(emptyVictim);
  const [editing, setEditing]   = useState(null);

  // Chart data
  const healthCounts = ['Critical', 'Stable', 'Recovered'].map(h => ({
    status: h,
    count: victims.filter(v => v.health_status === h).length,
  }));
  const genderCounts = ['Male', 'Female', 'Other'].map(g => ({
    gender: g,
    count: victims.filter(v => v.gender === g).length,
  }));

  const load = () => {
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (health) params.append('health', health);
    axios.get(`${API}/victims/search?${params}`).then(r => setVictims(r.data)).catch(console.error);
  };

  useEffect(() => {
    load();
    axios.get(`${API}/shelters`).then(r => setShelters(r.data)).catch(console.error);
  }, []);

  useEffect(() => { load(); }, [search, health]);

  const save = async () => {
    if (editing) await axios.put(`${API}/victims/${editing}`, form);
    else         await axios.post(`${API}/victims`, form);
    setModal(false); load();
  };

  const del = async id => {
    if (window.confirm('Delete this victim? This will be logged in the audit.')) {
      await axios.delete(`${API}/victims/${id}`); load();
    }
  };

  const { sorted, toggleSort, arrow } = useSortable(victims);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Victim Management</h2>
        <p style={styles.subtitle}>Register, search, and manage disaster victims</p>
      </div>

      {/* Charts */}
      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <strong>Health Status Breakdown</strong>
          <BarChart data={healthCounts} valueKey="count" labelKey="status" color="#aac4e0" />
        </div>
        <div style={styles.chartBox}>
          <strong>Gender Distribution</strong>
          <BarChart data={genderCounts} valueKey="count" labelKey="gender" color="#c4e0aa" />
        </div>
      </div>

      {/* Toolbar */}
      <div style={styles.toolbar}>
        <input
          placeholder="Search by name…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={styles.searchInput}
        />
        <select value={health} onChange={e => setHealth(e.target.value)} style={styles.searchInput}>
          <option value="">All Health Status</option>
          <option>Critical</option><option>Stable</option><option>Recovered</option>
        </select>
        <button style={styles.btnPrimary} onClick={() => { setForm(emptyVictim); setEditing(null); setModal(true); }}>
          + Add Victim
        </button>
      </div>

      {/* Table */}
      <div style={styles.card}>
        <SimpleTable>
          <thead>
            <tr>
              <Th col="full_name"     label="Name"       toggleSort={toggleSort} arrow={arrow} />
              <Th col="age"           label="Age"        toggleSort={toggleSort} arrow={arrow} />
              <Th col="gender"        label="Gender"     toggleSort={toggleSort} arrow={arrow} />
              <Th col="health_status" label="Health"     toggleSort={toggleSort} arrow={arrow} />
              <Th col="shelter_name"  label="Shelter"    toggleSort={toggleSort} arrow={arrow} />
              <Th col="managing_team" label="Team"       toggleSort={toggleSort} arrow={arrow} />
              <Th col="registered_at" label="Registered" toggleSort={toggleSort} arrow={arrow} />
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <EmptyRow cols={8} />}
            {sorted.map((v, i) => (
              <tr key={v.victim_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                <td style={styles.td}><strong>{v.full_name}</strong></td>
                <td style={styles.tdMono}>{v.age}</td>
                <td style={styles.td}>{v.gender}</td>
                <td style={styles.td}>
                  <span style={{
                    ...styles.badge,
                    background: v.health_status === 'Critical' ? '#f8d7da' : v.health_status === 'Stable' ? '#d4edda' : '#d1ecf1',
                    color:      v.health_status === 'Critical' ? '#721c24' : v.health_status === 'Stable' ? '#155724' : '#0c5460',
                  }}>{v.health_status}</span>
                </td>
                <td style={styles.td}>{v.shelter_name || '—'}</td>
                <td style={{ ...styles.td, color: '#666' }}>{v.managing_team || '—'}</td>
                <td style={{ ...styles.tdMono, fontSize: 12 }}>{new Date(v.registered_at).toLocaleDateString()}</td>
                <td style={styles.td}>
                  <button style={{ ...styles.btnSmall, marginRight: 4 }} onClick={() => { setForm(v); setEditing(v.victim_id); setModal(true); }}>Edit</button>
                  <button style={{ ...styles.btnSmall, ...styles.btnDanger }} onClick={() => del(v.victim_id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </SimpleTable>
      </div>

      {/* Modal */}
      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>{editing ? 'Edit Victim' : 'Add New Victim'}</h3>
            <div style={styles.formGrid}>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Full Name</label>
                <input style={styles.input} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Age</label>
                <input style={styles.input} type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Gender</label>
                <select style={styles.input} value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Health Status</label>
                <select style={styles.input} value={form.health_status} onChange={e => setForm({ ...form, health_status: e.target.value })}>
                  <option>Stable</option><option>Critical</option><option>Recovered</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Contact</label>
                <input style={styles.input} value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} />
              </div>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Assign Shelter</label>
                <select style={styles.input} value={form.shelter_id || ''} onChange={e => setForm({ ...form, shelter_id: e.target.value })}>
                  <option value="">Auto-assign</option>
                  {shelters.map(s => <option key={s.shelter_id} value={s.shelter_id}>{s.shelter_name} ({s.current_occupancy}/{s.total_capacity})</option>)}
                </select>
              </div>
            </div>
            <div style={styles.formActions}>
              <button style={styles.btnSecondary} onClick={() => setModal(false)}>Cancel</button>
              <button style={styles.btnPrimary} onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// SHELTERS
// ═════════════════════════════════════════════════════════════════════════════

const emptyShelter = { shelter_name: '', location: '', total_capacity: '', team_id: '', status: 'Active' };

export function Shelters() {
  const [shelters, setShelters] = useState([]);
  const [teams, setTeams]       = useState([]);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(emptyShelter);
  const [editing, setEditing]   = useState(null);
  const [tab, setTab]           = useState('list');
  const [classified, setClassified] = useState([]);

  const load = () => {
    axios.get(`${API}/shelters`).then(r => setShelters(r.data)).catch(console.error);
    axios.get(`${API}/teams`).then(r => setTeams(r.data)).catch(console.error);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (editing) await axios.put(`${API}/shelters/${editing}`, form);
    else         await axios.post(`${API}/shelters`, form);
    setModal(false); load();
  };

  const del = async id => {
    if (window.confirm('Delete shelter?')) { await axios.delete(`${API}/shelters/${id}`); load(); }
  };

  const runClassify = async () => {
    const r = await axios.get(`${API}/shelters/classify`);
    setClassified(r.data); setTab('classify');
  };

  const occData = shelters.map(s => ({ name: s.shelter_name, pct: s.occupancy_pct }));
  const { sorted, toggleSort, arrow } = useSortable(shelters);
  const { sorted: sortedC, toggleSort: toggleC, arrow: arrowC } = useSortable(classified);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Shelters</h2>
        <p style={styles.subtitle}>Manage shelter locations, capacity, and team assignments</p>
      </div>

      {/* Chart */}
      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <strong>Occupancy % per Shelter</strong>
          <BarChart data={occData} valueKey="pct" labelKey="name" color="#aac4e0" />
        </div>
      </div>

      {/* Tab bar */}
      <div style={styles.tabBar}>
        <TabBtn id="list"     label="All Shelters"         current={tab} onClick={setTab} />
        <TabBtn id="classify" label="Classification (SP)"  current={tab} onClick={setTab} />
        <button style={styles.cursorBtn} onClick={runClassify}>▶ Run Classify Procedure</button>
        <button style={{ ...styles.btnPrimary, marginLeft: 'auto' }} onClick={() => { setForm(emptyShelter); setEditing(null); setModal(true); }}>
          + Add Shelter
        </button>
      </div>

      <div style={styles.card}>
        {tab === 'list' && (
          <SimpleTable>
            <thead>
              <tr>
                <Th col="shelter_name"    label="Name"      toggleSort={toggleSort} arrow={arrow} />
                <Th col="location"        label="Location"  toggleSort={toggleSort} arrow={arrow} />
                <Th col="total_capacity"  label="Capacity"  toggleSort={toggleSort} arrow={arrow} />
                <Th col="current_occupancy" label="Current" toggleSort={toggleSort} arrow={arrow} />
                <Th col="occupancy_pct"   label="% Full"    toggleSort={toggleSort} arrow={arrow} />
                <Th col="team_name"       label="Team"      toggleSort={toggleSort} arrow={arrow} />
                <Th col="status"          label="Status"    toggleSort={toggleSort} arrow={arrow} />
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 && <EmptyRow cols={8} />}
              {sorted.map((s, i) => (
                <tr key={s.shelter_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                  <td style={styles.td}><strong>{s.shelter_name}</strong></td>
                  <td style={{ ...styles.td, color: '#666' }}>{s.location}</td>
                  <td style={styles.tdMono}>{s.total_capacity}</td>
                  <td style={styles.tdMono}>{s.current_occupancy}</td>
                  <td style={styles.tdMono}>{s.occupancy_pct}%</td>
                  <td style={styles.td}>{s.team_name || '—'}</td>
                  <td style={styles.td}>
                    <span style={{ ...styles.badge, background: s.status === 'Active' ? '#d4edda' : '#f8d7da', color: s.status === 'Active' ? '#155724' : '#721c24' }}>
                      {s.status}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <button style={{ ...styles.btnSmall, marginRight: 4 }} onClick={() => { setForm(s); setEditing(s.shelter_id); setModal(true); }}>Edit</button>
                    <button style={{ ...styles.btnSmall, ...styles.btnDanger }} onClick={() => del(s.shelter_id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </SimpleTable>
        )}

        {tab === 'classify' && (
          <SimpleTable>
            <thead>
              <tr>
                <Th col="shelter_name"   label="Shelter"    toggleSort={toggleC} arrow={arrowC} />
                <Th col="occupancy_pct"  label="Occ %"      toggleSort={toggleC} arrow={arrowC} />
                <Th col="load_level"     label="Load Level" toggleSort={toggleC} arrow={arrowC} />
              </tr>
            </thead>
            <tbody>
              {sortedC.length === 0 && <EmptyRow cols={3} msg="Click ▶ Run Classify Procedure to load." />}
              {sortedC.map((c, i) => (
                <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
                  <td style={styles.td}>{c.shelter_name}</td>
                  <td style={styles.tdMono}>{c.occupancy_pct}%</td>
                  <td style={styles.td}>
                    <span style={{
                      ...styles.badge,
                      background: c.load_level === 'Critical' ? '#f8d7da' : c.load_level === 'High' ? '#fff3cd' : '#d4edda',
                      color:      c.load_level === 'Critical' ? '#721c24' : c.load_level === 'High' ? '#856404' : '#155724',
                    }}>{c.load_level}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </SimpleTable>
        )}
      </div>

      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>{editing ? 'Edit Shelter' : 'Add Shelter'}</h3>
            <div style={styles.formGrid}>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Shelter Name</label>
                <input style={styles.input} value={form.shelter_name} onChange={e => setForm({ ...form, shelter_name: e.target.value })} />
              </div>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Location</label>
                <input style={styles.input} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Total Capacity</label>
                <input style={styles.input} type="number" value={form.total_capacity} onChange={e => setForm({ ...form, total_capacity: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Assign Team</label>
                <select style={styles.input} value={form.team_id || ''} onChange={e => setForm({ ...form, team_id: e.target.value })}>
                  <option value="">None</option>
                  {teams.map(t => <option key={t.team_id} value={t.team_id}>{t.team_name}</option>)}
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Status</label>
                <select style={styles.input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option>Active</option><option>Inactive</option><option>Full</option>
                </select>
              </div>
            </div>
            <div style={styles.formActions}>
              <button style={styles.btnSecondary} onClick={() => setModal(false)}>Cancel</button>
              <button style={styles.btnPrimary} onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// TEAMS
// ═════════════════════════════════════════════════════════════════════════════

const emptyTeam = { team_name: '', specialization: '', contact: '', status: 'Active' };

export function Teams() {
  const [teams, setTeams]     = useState([]);
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(emptyTeam);
  const [editing, setEditing] = useState(null);

  const specCounts = [...new Set(teams.map(t => t.specialization))].map(s => ({
    spec: s || 'Unknown',
    count: teams.filter(t => t.specialization === s).length,
  }));
  const statusCounts = ['Active', 'Inactive'].map(s => ({
    status: s,
    count: teams.filter(t => (t.status || 'Active') === s).length,
  }));

  const load = () => axios.get(`${API}/teams`).then(r => setTeams(r.data)).catch(console.error);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (editing) await axios.put(`${API}/teams/${editing}`, form);
    else         await axios.post(`${API}/teams`, form);
    setModal(false); load();
  };

  const del = async id => {
    if (window.confirm('Delete team?')) { await axios.delete(`${API}/teams/${id}`); load(); }
  };

  const { sorted, toggleSort, arrow } = useSortable(teams);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Rescue Teams</h2>
        <p style={styles.subtitle}>Manage rescue team assignments and specializations</p>
      </div>

      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <strong>Teams by Specialization</strong>
          <BarChart data={specCounts} valueKey="count" labelKey="spec" color="#aac4e0" />
        </div>
        <div style={styles.chartBox}>
          <strong>Active vs Inactive</strong>
          <BarChart data={statusCounts} valueKey="count" labelKey="status" color="#c4e0aa" />
        </div>
      </div>

      <div style={styles.toolbar}>
        <button style={styles.btnPrimary} onClick={() => { setForm(emptyTeam); setEditing(null); setModal(true); }}>
          + Add Team
        </button>
      </div>

      <div style={styles.card}>
        <SimpleTable>
          <thead>
            <tr>
              <Th col="team_name"      label="Team Name"      toggleSort={toggleSort} arrow={arrow} />
              <Th col="specialization" label="Specialization" toggleSort={toggleSort} arrow={arrow} />
              <Th col="contact"        label="Contact"        toggleSort={toggleSort} arrow={arrow} />
              <Th col="status"         label="Status"         toggleSort={toggleSort} arrow={arrow} />
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <EmptyRow cols={5} />}
            {sorted.map((t, i) => {
              const status = t.status || 'Active';
              return (
                <tr key={t.team_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                  <td style={styles.td}><strong>{t.team_name}</strong></td>
                  <td style={styles.td}>{t.specialization}</td>
                  <td style={{ ...styles.tdMono, fontSize: 12 }}>{t.contact}</td>
                  <td style={styles.td}>
                    <span style={{ ...styles.badge, background: status === 'Active' ? '#d4edda' : '#f8d7da', color: status === 'Active' ? '#155724' : '#721c24' }}>
                      {status}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <button style={{ ...styles.btnSmall, marginRight: 4 }} onClick={() => { setForm(t); setEditing(t.team_id); setModal(true); }}>Edit</button>
                    <button style={{ ...styles.btnSmall, ...styles.btnDanger }} onClick={() => del(t.team_id)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </SimpleTable>
      </div>

      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>{editing ? 'Edit Team' : 'Add Team'}</h3>
            <div style={styles.formGrid}>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Team Name</label>
                <input style={styles.input} value={form.team_name} onChange={e => setForm({ ...form, team_name: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Specialization</label>
                <input style={styles.input} value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Contact</label>
                <input style={styles.input} value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Status</label>
                <select style={styles.input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option>Active</option><option>Inactive</option>
                </select>
              </div>
            </div>
            <div style={styles.formActions}>
              <button style={styles.btnSecondary} onClick={() => setModal(false)}>Cancel</button>
              <button style={styles.btnPrimary} onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// RESOURCES
// ═════════════════════════════════════════════════════════════════════════════

const emptyResource = { resource_name: '', category: 'Food', quantity: '', unit: '', low_stock_threshold: 10 };

export function Resources() {
  const [resources, setResources] = useState([]);
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState(emptyResource);
  const [editing, setEditing]     = useState(null);

  const catData = ['Food', 'Water', 'Medicine', 'Equipment', 'Other'].map(c => ({
    category: c,
    count: resources.filter(r => r.category === c).length,
  })).filter(d => d.count > 0);

  const lowStockData = resources
    .filter(r => r.quantity <= r.low_stock_threshold)
    .map(r => ({ name: r.resource_name, qty: r.quantity }));

  const load = () => axios.get(`${API}/resources`).then(r => setResources(r.data)).catch(console.error);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (editing) await axios.put(`${API}/resources/${editing}`, form);
    else         await axios.post(`${API}/resources`, form);
    setModal(false); load();
  };

  const del = async id => {
    if (window.confirm('Delete resource?')) { await axios.delete(`${API}/resources/${id}`); load(); }
  };

  const { sorted, toggleSort, arrow } = useSortable(resources);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Resource Management</h2>
        <p style={styles.subtitle}>Track food, water, medicine, and equipment inventory</p>
      </div>

      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <strong>Items by Category</strong>
          <BarChart data={catData} valueKey="count" labelKey="category" color="#aac4e0" />
        </div>
        <div style={styles.chartBox}>
          <strong>Low Stock Alert</strong>
          <BarChart data={lowStockData} valueKey="qty" labelKey="name" color="#e0aaaa" />
        </div>
      </div>

      <div style={styles.toolbar}>
        <button style={styles.btnPrimary} onClick={() => { setForm(emptyResource); setEditing(null); setModal(true); }}>
          + Add Resource
        </button>
      </div>

      <div style={styles.card}>
        <SimpleTable>
          <thead>
            <tr>
              <Th col="resource_name"      label="Resource"    toggleSort={toggleSort} arrow={arrow} />
              <Th col="category"           label="Category"    toggleSort={toggleSort} arrow={arrow} />
              <Th col="quantity"           label="Quantity"    toggleSort={toggleSort} arrow={arrow} />
              <Th col="unit"               label="Unit"        toggleSort={toggleSort} arrow={arrow} />
              <Th col="low_stock_threshold" label="Threshold"  toggleSort={toggleSort} arrow={arrow} />
              <th style={styles.th}>Stock Level</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <EmptyRow cols={7} />}
            {sorted.map((r, i) => (
              <tr key={r.resource_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                <td style={styles.td}><strong>{r.resource_name}</strong></td>
                <td style={styles.td}>{r.category}</td>
                <td style={styles.tdMono}>{r.quantity}</td>
                <td style={{ ...styles.td, color: '#666' }}>{r.unit}</td>
                <td style={styles.tdMono}>{r.low_stock_threshold}</td>
                <td style={styles.td}>
                  {r.quantity <= r.low_stock_threshold
                    ? <span style={{ ...styles.badge, background: '#f8d7da', color: '#721c24' }}>⚠ Low Stock</span>
                    : <span style={{ ...styles.badge, background: '#d4edda', color: '#155724' }}>OK</span>}
                </td>
                <td style={styles.td}>
                  <button style={{ ...styles.btnSmall, marginRight: 4 }} onClick={() => { setForm(r); setEditing(r.resource_id); setModal(true); }}>Edit</button>
                  <button style={{ ...styles.btnSmall, ...styles.btnDanger }} onClick={() => del(r.resource_id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </SimpleTable>
      </div>

      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>{editing ? 'Edit Resource' : 'Add Resource'}</h3>
            <div style={styles.formGrid}>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Resource Name</label>
                <input style={styles.input} value={form.resource_name} onChange={e => setForm({ ...form, resource_name: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Category</label>
                <select style={styles.input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option>Food</option><option>Water</option><option>Medicine</option><option>Equipment</option><option>Other</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Unit</label>
                <input style={styles.input} value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Quantity</label>
                <input style={styles.input} type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Low Stock Threshold</label>
                <input style={styles.input} type="number" value={form.low_stock_threshold} onChange={e => setForm({ ...form, low_stock_threshold: e.target.value })} />
              </div>
            </div>
            <div style={styles.formActions}>
              <button style={styles.btnSecondary} onClick={() => setModal(false)}>Cancel</button>
              <button style={styles.btnPrimary} onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// DISTRIBUTION
// ═════════════════════════════════════════════════════════════════════════════

const emptyDist = { resource_id: '', shelter_id: '', team_id: '', quantity_sent: '', notes: '' };

export function Distribution() {
  const [history, setHistory]     = useState([]);
  const [shelters, setShelters]   = useState([]);
  const [teams, setTeams]         = useState([]);
  const [resources, setResources] = useState([]);
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState(emptyDist);

  // Chart: qty sent per resource
  const resChart = Object.values(
    history.reduce((acc, d) => {
      acc[d.resource_name] = acc[d.resource_name] || { name: d.resource_name, total: 0 };
      acc[d.resource_name].total += Number(d.quantity_sent) || 0;
      return acc;
    }, {})
  );

  const load = () => {
    axios.get(`${API}/distribution`).then(r => setHistory(r.data)).catch(console.error);
    axios.get(`${API}/shelters`).then(r => setShelters(r.data)).catch(console.error);
    axios.get(`${API}/teams`).then(r => setTeams(r.data)).catch(console.error);
    axios.get(`${API}/resources`).then(r => setResources(r.data)).catch(console.error);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    await axios.post(`${API}/distribution`, form);
    setModal(false); load();
  };

  const { sorted, toggleSort, arrow } = useSortable(history);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Distribution</h2>
        <p style={styles.subtitle}>Log and track resource distribution to shelters</p>
      </div>

      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <strong>Total Distributed per Resource</strong>
          <BarChart data={resChart} valueKey="total" labelKey="name" color="#aac4e0" />
        </div>
      </div>

      <div style={styles.toolbar}>
        <button style={styles.btnPrimary} onClick={() => { setForm(emptyDist); setModal(true); }}>
          + Log Distribution
        </button>
      </div>

      <div style={styles.card}>
        <SimpleTable>
          <thead>
            <tr>
              <Th col="resource_name"  label="Resource"  toggleSort={toggleSort} arrow={arrow} />
              <Th col="category"       label="Category"  toggleSort={toggleSort} arrow={arrow} />
              <Th col="shelter_name"   label="Shelter"   toggleSort={toggleSort} arrow={arrow} />
              <Th col="team_name"      label="Team"      toggleSort={toggleSort} arrow={arrow} />
              <Th col="quantity_sent"  label="Qty Sent"  toggleSort={toggleSort} arrow={arrow} />
              <Th col="notes"          label="Notes"     toggleSort={toggleSort} arrow={arrow} />
              <Th col="distributed_at" label="Date"      toggleSort={toggleSort} arrow={arrow} />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && <EmptyRow cols={7} />}
            {sorted.map((d, i) => (
              <tr key={d.dist_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                <td style={styles.td}><strong>{d.resource_name}</strong></td>
                <td style={styles.td}>{d.category}</td>
                <td style={styles.td}>{d.shelter_name}</td>
                <td style={{ ...styles.td, color: '#666' }}>{d.team_name}</td>
                <td style={styles.tdMono}>{d.quantity_sent}</td>
                <td style={{ ...styles.td, color: '#666' }}>{d.notes || '—'}</td>
                <td style={{ ...styles.tdMono, fontSize: 12 }}>{new Date(d.distributed_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </SimpleTable>
      </div>

      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>Log Distribution</h3>
            <div style={styles.formGrid}>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Resource</label>
                <select style={styles.input} value={form.resource_id} onChange={e => setForm({ ...form, resource_id: e.target.value })}>
                  <option value="">Select resource</option>
                  {resources.map(r => <option key={r.resource_id} value={r.resource_id}>{r.resource_name} (Stock: {r.quantity})</option>)}
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Shelter</label>
                <select style={styles.input} value={form.shelter_id} onChange={e => setForm({ ...form, shelter_id: e.target.value })}>
                  <option value="">Select shelter</option>
                  {shelters.map(s => <option key={s.shelter_id} value={s.shelter_id}>{s.shelter_name}</option>)}
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Team</label>
                <select style={styles.input} value={form.team_id} onChange={e => setForm({ ...form, team_id: e.target.value })}>
                  <option value="">Select team</option>
                  {teams.map(t => <option key={t.team_id} value={t.team_id}>{t.team_name}</option>)}
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Quantity</label>
                <input style={styles.input} type="number" value={form.quantity_sent} onChange={e => setForm({ ...form, quantity_sent: e.target.value })} />
              </div>
              <div style={styles.formGroupFull}>
                <label style={styles.label}>Notes</label>
                <input style={styles.input} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div style={styles.formActions}>
              <button style={styles.btnSecondary} onClick={() => setModal(false)}>Cancel</button>
              <button style={styles.btnPrimary} onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// AUDIT LOG
// ═════════════════════════════════════════════════════════════════════════════

export function AuditLog() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    axios.get(`${API}/audit`).then(r => setLogs(r.data)).catch(console.error);
  }, []);

  const actionCounts = [...new Set(logs.map(l => l.action))].map(a => ({
    action: a,
    count: logs.filter(l => l.action === a).length,
  }));

  const { sorted, toggleSort, arrow } = useSortable(logs);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h2 style={styles.title}>Audit Log</h2>
        <p style={styles.subtitle}>Trigger-generated log of all victim deletions</p>
      </div>

      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <strong>Actions Logged</strong>
          <BarChart data={actionCounts} valueKey="count" labelKey="action" color="#e0aaaa" />
        </div>
        <div style={styles.chartBox}>
          <strong style={{ color: '#888' }}>Total Records: {logs.length}</strong>
          <p style={{ fontSize: 13, color: '#555', marginTop: 8 }}>
            Every time a victim is deleted, a MySQL TRIGGER automatically inserts a record into the <code>VictimAuditLog</code> table. Delete a victim from the Victims page to see it appear here.
          </p>
        </div>
      </div>

      <div style={styles.card}>
        <SimpleTable>
          <thead>
            <tr>
              <Th col="log_id"      label="Log ID"      toggleSort={toggleSort} arrow={arrow} />
              <Th col="victim_id"   label="Victim ID"   toggleSort={toggleSort} arrow={arrow} />
              <Th col="full_name"   label="Victim Name" toggleSort={toggleSort} arrow={arrow} />
              <Th col="action"      label="Action"      toggleSort={toggleSort} arrow={arrow} />
              <Th col="action_time" label="Timestamp"   toggleSort={toggleSort} arrow={arrow} />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <EmptyRow cols={5} msg="No audit records yet. Delete a victim to see the trigger in action." />
            )}
            {sorted.map((l, i) => (
              <tr key={l.log_id} style={i % 2 === 0 ? styles.rowEven : {}}>
                <td style={styles.tdMono}>#{l.log_id}</td>
                <td style={styles.tdMono}>{l.victim_id}</td>
                <td style={styles.td}>{l.full_name}</td>
                <td style={styles.td}>
                  <span style={{ ...styles.badge, background: '#f8d7da', color: '#721c24' }}>{l.action}</span>
                </td>
                <td style={{ ...styles.tdMono, fontSize: 12 }}>{new Date(l.action_time).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </SimpleTable>
      </div>
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// STYLES  (same plain white theme as Reports.jsx)
// ═════════════════════════════════════════════════════════════════════════════
const styles = {
  page: {
    background: '#ffffff',
    minHeight: '100vh',
    padding: '24px',
    fontFamily: 'Arial, sans-serif',
    color: '#222',
  },
  header: {
    borderBottom: '2px solid #333',
    paddingBottom: 12,
    marginBottom: 20,
  },
  title: {
    margin: 0,
    fontSize: 22,
    fontWeight: 'bold',
  },
  subtitle: {
    margin: '4px 0 0',
    fontSize: 13,
    color: '#555',
  },

  // Stat grid (Dashboard)
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    border: '1px solid #ccc',
    padding: '14px 16px',
    background: '#fafafa',
  },

  // Charts
  chartsRow: {
    display: 'flex',
    gap: 20,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  chartBox: {
    flex: 1,
    minWidth: 260,
    border: '1px solid #ccc',
    padding: 12,
    background: '#fff',
  },

  // Toolbar
  toolbar: {
    display: 'flex',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  searchInput: {
    padding: '5px 10px',
    border: '1px solid #ccc',
    fontSize: 13,
    background: '#fff',
    minWidth: 160,
  },

  // Tabs
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
    borderBottom: '1px solid #ccc',
    paddingBottom: 10,
    alignItems: 'center',
  },
  tabBtn: {
    padding: '5px 12px',
    border: '1px solid #aaa',
    background: '#f5f5f5',
    cursor: 'pointer',
    fontSize: 13,
    borderRadius: 3,
  },
  tabBtnActive: {
    background: '#333',
    color: '#fff',
    borderColor: '#333',
  },
  cursorBtn: {
    padding: '5px 12px',
    border: '1px solid #333',
    background: '#fff',
    cursor: 'pointer',
    fontSize: 13,
    borderRadius: 3,
  },

  // Card / Table
  card: {
    border: '1px solid #ccc',
    background: '#fff',
  },
  tableWrap: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 13,
  },
  th: {
    padding: '8px 12px',
    background: '#f0f0f0',
    borderBottom: '2px solid #999',
    borderRight: '1px solid #ddd',
    textAlign: 'left',
    cursor: 'pointer',
    userSelect: 'none',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '6px 12px',
    borderBottom: '1px solid #e0e0e0',
    borderRight: '1px solid #e8e8e8',
  },
  tdMono: {
    padding: '6px 12px',
    borderBottom: '1px solid #e0e0e0',
    borderRight: '1px solid #e8e8e8',
    fontFamily: 'monospace',
  },
  rowEven: {
    background: '#fafafa',
  },
  arrowBoth: {
    color: '#bbb',
    fontSize: 12,
    marginLeft: 4,
  },
  arrowActive: {
    color: '#333',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },

  // Badge
  badge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 3,
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Buttons
  btnPrimary: {
    padding: '6px 14px',
    background: '#333',
    color: '#fff',
    border: '1px solid #333',
    cursor: 'pointer',
    fontSize: 13,
    borderRadius: 3,
  },
  btnSecondary: {
    padding: '6px 14px',
    background: '#f5f5f5',
    color: '#333',
    border: '1px solid #aaa',
    cursor: 'pointer',
    fontSize: 13,
    borderRadius: 3,
  },
  btnSmall: {
    padding: '3px 10px',
    background: '#f0f0f0',
    color: '#333',
    border: '1px solid #aaa',
    cursor: 'pointer',
    fontSize: 12,
    borderRadius: 3,
  },
  btnDanger: {
    background: '#f8d7da',
    color: '#721c24',
    border: '1px solid #f5c6cb',
  },

  // Modal
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: '#fff',
    border: '1px solid #ccc',
    padding: 24,
    width: '100%',
    maxWidth: 520,
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalTitle: {
    margin: '0 0 16px',
    fontSize: 17,
    borderBottom: '1px solid #ddd',
    paddingBottom: 10,
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  formGroupFull: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    gridColumn: '1 / -1',
  },
  label: {
    fontSize: 12,
    color: '#555',
    fontWeight: 'bold',
  },
  input: {
    padding: '6px 8px',
    border: '1px solid #ccc',
    fontSize: 13,
    background: '#fff',
    width: '100%',
    boxSizing: 'border-box',
  },
  formActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 20,
    paddingTop: 12,
    borderTop: '1px solid #eee',
  },
};