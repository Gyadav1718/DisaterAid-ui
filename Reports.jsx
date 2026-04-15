import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

// ── Reusable sortable table hook ──────────────────────────────────────────────
function useSortable(data) {
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc'); // 'asc' | 'desc'

  const toggleSort = (col) => {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  };

  const sorted = [...data].sort((a, b) => {
    if (!sortCol) return 0;
    const va = a[sortCol] ?? '';
    const vb = b[sortCol] ?? '';
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const arrow = (col) => {
    if (sortCol !== col) return <span style={styles.arrowBoth}>⇅</span>;
    return sortDir === 'asc'
      ? <span style={styles.arrowActive}>↑</span>
      : <span style={styles.arrowActive}>↓</span>;
  };

  return { sorted, toggleSort, arrow };
}

// ── Th with sort button ───────────────────────────────────────────────────────
function Th({ col, label, toggleSort, arrow }) {
  return (
    <th style={styles.th} onClick={() => toggleSort(col)}>
      {label} {arrow(col)}
    </th>
  );
}

// ── Simple table wrapper ──────────────────────────────────────────────────────
function SimpleTable({ children }) {
  return (
    <div style={styles.tableWrap}>
      <table style={styles.table}>{children}</table>
    </div>
  );
}

// ── Tab button ────────────────────────────────────────────────────────────────
function TabBtn({ id, label, current, onClick }) {
  const active = id === current;
  return (
    <button
      onClick={() => onClick(id)}
      style={{ ...styles.tabBtn, ...(active ? styles.tabBtnActive : {}) }}
    >
      {label}
    </button>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// SECTION COMPONENTS
// ═════════════════════════════════════════════════════════════════════════════

// ── 1. Relief Summary (VIEW) ──────────────────────────────────────────────────
function ReliefSummaryTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="shelter_name"       label="Shelter"           toggleSort={toggleSort} arrow={arrow} />
          <Th col="resource_name"      label="Resource"          toggleSort={toggleSort} arrow={arrow} />
          <Th col="category"           label="Category"          toggleSort={toggleSort} arrow={arrow} />
          <Th col="total_distributed"  label="Total Distributed" toggleSort={toggleSort} arrow={arrow} />
          <Th col="distribution_count" label="Times Distributed" toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((s, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.td}>{s.shelter_name}</td>
            <td style={styles.td}>{s.resource_name}</td>
            <td style={styles.td}>{s.category}</td>
            <td style={styles.tdMono}>{s.total_distributed}</td>
            <td style={styles.tdMono}>{s.distribution_count}</td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── 2. Below Average Stock (Correlated Subquery) ──────────────────────────────
function BelowAvgTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="resource_name" label="Resource"  toggleSort={toggleSort} arrow={arrow} />
          <Th col="category"      label="Category"  toggleSort={toggleSort} arrow={arrow} />
          <Th col="quantity"      label="Quantity"  toggleSort={toggleSort} arrow={arrow} />
          <Th col="unit"          label="Unit"      toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((r, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.td}>{r.resource_name}</td>
            <td style={styles.td}>{r.category}</td>
            <td style={{ ...styles.tdMono, color: '#cc7700' }}>{r.quantity}</td>
            <td style={styles.td}>{r.unit}</td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── 3. Occupancy Summary (Cursor Procedure) ───────────────────────────────────
function OccupancyTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="shelter_name"  label="Shelter"     toggleSort={toggleSort} arrow={arrow} />
          <Th col="occupancy_pct" label="Occupancy %" toggleSort={toggleSort} arrow={arrow} />
          <Th col="status_label"  label="Status"      toggleSort={toggleSort} arrow={arrow} />
          <Th col="updated_at"    label="Updated At"  toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((o, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.td}>{o.shelter_name}</td>
            <td style={styles.tdMono}>{o.occupancy_pct}%</td>
            <td style={styles.td}>{o.status_label}</td>
            <td style={{ ...styles.tdMono, fontSize: 12 }}>
              {new Date(o.updated_at).toLocaleString()}
            </td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── 4. All Victims (Easy Query) ───────────────────────────────────────────────
function AllVictimsTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="victim_id"     label="ID"            toggleSort={toggleSort} arrow={arrow} />
          <Th col="full_name"     label="Name"          toggleSort={toggleSort} arrow={arrow} />
          <Th col="age"           label="Age"           toggleSort={toggleSort} arrow={arrow} />
          <Th col="health_status" label="Health Status" toggleSort={toggleSort} arrow={arrow} />
          <Th col="shelter_id"    label="Shelter ID"    toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((v, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.tdMono}>{v.victim_id}</td>
            <td style={styles.td}>{v.full_name}</td>
            <td style={styles.tdMono}>{v.age}</td>
            <td style={{
              ...styles.td,
              color: v.health_status === 'Critical' ? '#cc0000'
                   : v.health_status === 'Stable'   ? '#007700'
                   : '#555'
            }}>
              {v.health_status}
            </td>
            <td style={styles.tdMono}>{v.shelter_id}</td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── 5. All Shelters (Easy Query) ──────────────────────────────────────────────
function AllSheltersTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="shelter_id"         label="ID"                toggleSort={toggleSort} arrow={arrow} />
          <Th col="shelter_name"       label="Name"              toggleSort={toggleSort} arrow={arrow} />
          <Th col="location"           label="Location"          toggleSort={toggleSort} arrow={arrow} />
          <Th col="capacity"           label="Capacity"          toggleSort={toggleSort} arrow={arrow} />
          <Th col="current_occupancy"  label="Current Occupancy" toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((s, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.tdMono}>{s.shelter_id}</td>
            <td style={styles.td}>{s.shelter_name}</td>
            <td style={styles.td}>{s.location}</td>
            <td style={styles.tdMono}>{s.capacity}</td>
            <td style={styles.tdMono}>{s.current_occupancy}</td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── 6. All Rescue Teams (Easy Query) ─────────────────────────────────────────
function AllTeamsTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="team_id"        label="ID"            toggleSort={toggleSort} arrow={arrow} />
          <Th col="team_name"      label="Team Name"     toggleSort={toggleSort} arrow={arrow} />
          <Th col="contact_number" label="Contact"       toggleSort={toggleSort} arrow={arrow} />
          <Th col="area_assigned"  label="Area Assigned" toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((t, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.tdMono}>{t.team_id}</td>
            <td style={styles.td}>{t.team_name}</td>
            <td style={styles.td}>{t.contact_number}</td>
            <td style={styles.td}>{t.area_assigned}</td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── 7. All Resources (Easy Query) ─────────────────────────────────────────────
function AllResourcesTab({ data }) {
  const { sorted, toggleSort, arrow } = useSortable(data);
  return (
    <SimpleTable>
      <thead>
        <tr>
          <Th col="resource_id"   label="ID"           toggleSort={toggleSort} arrow={arrow} />
          <Th col="resource_name" label="Resource"     toggleSort={toggleSort} arrow={arrow} />
          <Th col="category"      label="Category"     toggleSort={toggleSort} arrow={arrow} />
          <Th col="quantity"      label="Quantity"     toggleSort={toggleSort} arrow={arrow} />
          <Th col="unit"          label="Unit"         toggleSort={toggleSort} arrow={arrow} />
          <Th col="shelter_name"  label="At Shelter"   toggleSort={toggleSort} arrow={arrow} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((r, i) => (
          <tr key={i} style={i % 2 === 0 ? styles.rowEven : {}}>
            <td style={styles.tdMono}>{r.resource_id}</td>
            <td style={styles.td}>{r.resource_name}</td>
            <td style={styles.td}>{r.category}</td>
            <td style={styles.tdMono}>{r.quantity}</td>
            <td style={styles.td}>{r.unit}</td>
            <td style={styles.td}>{r.shelter_name || '—'}</td>
          </tr>
        ))}
      </tbody>
    </SimpleTable>
  );
}

// ── Bar chart (simple, no library) ───────────────────────────────────────────
function BarChart({ data, valueKey, labelKey, color }) {
  if (!data || data.length === 0) return <p style={{ color: '#888' }}>No data</p>;
  const max = Math.max(...data.map(d => Number(d[valueKey]) || 0));
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', height: 160, padding: '8px 0' }}>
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


// ═════════════════════════════════════════════════════════════════════════════
// MAIN REPORTS COMPONENT
// ═════════════════════════════════════════════════════════════════════════════
export function Reports() {

  const [tab, setTab] = useState('summary');

  // Advanced query states
  const [summary,      setSummary]      = useState([]);
  const [belowAvg,     setBelowAvg]     = useState([]);
  const [occSummary,   setOccSummary]   = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [lowStockData, setLowStockData] = useState([]);

  // Easy query states
  const [victims,   setVictims]   = useState([]);
  const [shelters,  setShelters]  = useState([]);
  const [teams,     setTeams]     = useState([]);
  const [resources, setResources] = useState([]);

  const [filterCategory, setFilterCategory] = useState('All');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get(`${API}/reports/relief-summary`).then(r => setSummary(r.data)).catch(console.error);
    axios.get(`${API}/reports/below-avg-stock`).then(r => setBelowAvg(r.data)).catch(console.error);
    axios.get(`${API}/reports/resource-category-usage`).then(r => setCategoryData(r.data)).catch(console.error);
    axios.get(`${API}/reports/low-stock-chart`).then(r => setLowStockData(r.data)).catch(console.error);
    axios.get(`${API}/reports/all-victims`).then(r => setVictims(r.data)).catch(console.error);
    axios.get(`${API}/reports/all-shelters`).then(r => setShelters(r.data)).catch(console.error);
    axios.get(`${API}/reports/all-teams`).then(r => setTeams(r.data)).catch(console.error);
    axios.get(`${API}/reports/all-resources`).then(r => setResources(r.data)).catch(console.error);
  }, []);

  const runCursor = async () => {
    setLoading(true);
    try {
      const r = await axios.post(`${API}/reports/update-occupancy-summary`);
      setOccSummary(r.data);
      setTab('occupancy');
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const tabs = [
    { id: 'summary',   label: 'Relief Summary (VIEW)' },
    { id: 'belowavg',  label: 'Below Avg Stock (Subquery)' },
    { id: 'occupancy', label: 'Occupancy (Cursor)' },
    { id: 'victims',   label: 'All Victims' },
    { id: 'shelters',  label: 'All Shelters' },
    { id: 'teams',     label: 'All Teams' },
    { id: 'resources', label: 'All Resources' },
  ];

  const filteredCategory = categoryData.filter(
    d => filterCategory === 'All' || d.category === filterCategory
  );

  return (
    <div style={styles.page}>

      {/* PAGE HEADER */}
      <div style={styles.header}>
        <h2 style={styles.title}>SQL Reports</h2>
        <p style={styles.subtitle}>Views · Subqueries · Stored Procedures · Cursor · Basic Queries</p>
      </div>

      {/* CHARTS ROW */}
      <div style={styles.chartsRow}>
        <div style={styles.chartBox}>
          <div style={styles.chartHeader}>
            <strong>Category-wise Resource Usage</strong>
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              style={styles.select}
            >
              {['All', 'Food', 'Water', 'Medicine', 'Equipment'].map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <BarChart data={filteredCategory} valueKey="total_quantity" labelKey="category" color="#aac4e0" />
        </div>
        <div style={styles.chartBox}>
          <strong>Low Stock Alert</strong>
          <BarChart data={lowStockData} valueKey="quantity" labelKey="resource_name" color="#e0aaaa" />
        </div>
      </div>

      {/* TABS */}
      <div style={styles.tabBar}>
        {tabs.map(t => (
          <TabBtn key={t.id} id={t.id} label={t.label} current={tab} onClick={setTab} />
        ))}
        <button style={styles.cursorBtn} onClick={runCursor} disabled={loading}>
          {loading ? 'Running…' : '▶ Run Cursor Procedure'}
        </button>
      </div>

      {/* TABLE SECTION */}
      <div style={styles.card}>
        {tab === 'summary'   && <ReliefSummaryTab  data={summary}    />}
        {tab === 'belowavg'  && <BelowAvgTab       data={belowAvg}   />}
        {tab === 'occupancy' && <OccupancyTab      data={occSummary} />}
        {tab === 'victims'   && <AllVictimsTab     data={victims}    />}
        {tab === 'shelters'  && <AllSheltersTab    data={shelters}   />}
        {tab === 'teams'     && <AllTeamsTab       data={teams}      />}
        {tab === 'resources' && <AllResourcesTab   data={resources}  />}
      </div>

    </div>
  );
}

export default Reports;


// ═════════════════════════════════════════════════════════════════════════════
// STYLES  (plain white theme, no fancy stuff)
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
  chartHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  select: {
    padding: '3px 6px',
    border: '1px solid #ccc',
    background: '#fff',
    fontSize: 13,
  },

  // Tabs
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
    borderBottom: '1px solid #ccc',
    paddingBottom: 10,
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
    marginLeft: 'auto',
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
};
