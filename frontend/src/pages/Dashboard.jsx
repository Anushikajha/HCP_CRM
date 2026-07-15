import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHCPs, deleteInteraction, updateInteraction } from '../redux/slices/interactionSlice';
import { Search, Trash2, Edit, Calendar, User, Heart, MessageSquare, AlertCircle, CheckCircle, RefreshCw, Eye } from 'lucide-react';

export default function Dashboard() {
  const dispatch = useDispatch();
  const { hcpList, loading, error } = useSelector((state) => state.interactions);
  const [searchTerm, setSearchTerm] = useState('');
  
  // States for inline editor modal
  const [editingId, setEditingId] = useState(null);
  const [editNotes, setEditNotes] = useState('');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editDuration, setEditDuration] = useState(30);
  
  // Detailed View Modal
  const [viewingRecord, setViewingRecord] = useState(null);

  useEffect(() => {
    dispatch(fetchHCPs(searchTerm));
  }, [dispatch, searchTerm]);

  // Aggregate stats from the fetched database data
  const totalDoctors = hcpList.length;
  let totalInteractions = 0;
  let scheduledFollowups = 0;
  let positiveSentiments = 0;

  // Format interactions flat list for display
  const allInteractions = [];
  hcpList.forEach(doctor => {
    if (doctor.interactions) {
      totalInteractions += doctor.interactions.length;
      doctor.interactions.forEach(inter => {
        if (inter.sentiment === 'Positive') positiveSentiments++;
        if (inter.follow_up_required) scheduledFollowups++;
        
        allInteractions.push({
          id: inter.id,
          date: inter.interaction_date,
          notes: inter.discussion_notes,
          summary: inter.summary,
          sentiment: inter.sentiment,
          products: inter.products_discussed,
          priority: inter.priority,
          doctorName: doctor.name,
          hospital: doctor.hospital,
          specialty: doctor.specialty,
          doctorId: doctor.id
        });
      });
    }
  });

  // Sort interactions by date descending
  allInteractions.sort((a, b) => new Date(b.date) - new Date(a.date));

  scheduledFollowups = allInteractions.filter((item) => item.follow_up_required || (item.notes && item.notes.includes('reminder'))).length;

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this interaction?")) {
      dispatch(deleteInteraction(id)).then(() => {
        dispatch(fetchHCPs(searchTerm));
      });
    }
  };

  const startEdit = (record) => {
    setEditingId(record.id);
    setEditNotes(record.notes);
    setEditPriority(record.priority || 'Medium');
    setEditDuration(record.duration_minutes || 30);
  };

  const handleUpdateSubmit = (e) => {
    e.preventDefault();
    const payload = {
      discussion_notes: editNotes,
      priority: editPriority,
      duration_minutes: Number(editDuration),
      user_id: 1 // default rep
    };

    dispatch(updateInteraction({ id: editingId, data: payload })).then((res) => {
      if (res.meta.requestStatus === 'fulfilled') {
        setEditingId(null);
        dispatch(fetchHCPs(searchTerm));
      }
    });
  };

  const stats = [
    { title: 'Total Doctors', val: totalDoctors, icon: <User size={24} color="#3b82f6" />, bg: '#eff6ff' },
    { title: 'Logged Meetings', val: totalInteractions, icon: <MessageSquare size={24} color="#10b981" />, bg: '#ecfdf5' },
    { title: 'Follow-ups Set', val: scheduledFollowups, icon: <Calendar size={24} color="#f59e0b" />, bg: '#fffbeb' },
    { title: 'Positivity Rating', val: totalInteractions > 0 ? `${Math.round((positiveSentiments / totalInteractions) * 100)}%` : '0%', icon: <Heart size={24} color="#ef4444" />, bg: '#fef2f2' }
  ];

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>CRM Dashboard</h1>
      <p style={styles.subtitle}>Welcome back. Here is your medical representative activity snapshot.</p>
      
      {/* Stats Cards Row */}
      <div style={styles.statsRow}>
        {stats.map((stat, i) => (
          <div key={i} className="glass-panel" style={styles.statCard}>
            <div style={{ ...styles.iconBg, backgroundColor: stat.bg }}>
              {stat.icon}
            </div>
            <div style={styles.statInfo}>
              <span style={styles.statTitle}>{stat.title}</span>
              <span style={styles.statVal}>{stat.val}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="glass-panel" style={{ marginTop: '24px' }}>
        <div style={styles.tableHeader}>
          <h2 style={styles.tableTitle}>Recent Interactions & HCP Logs</h2>
          <div style={styles.searchBar}>
            <Search size={18} color="#64748b" style={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Search by doctor, hospital, or product..." 
              style={styles.searchInput}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {loading && <RefreshCw size={16} className="animate-spin" style={{ color: '#2563eb' }} />}
          </div>
        </div>

        {error && (
          <div style={styles.errorBox}>
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* Interactions Table */}
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.thRow}>
                <th style={styles.th}>HCP (Doctor)</th>
                <th style={styles.th}>Hospital / Specialty</th>
                <th style={styles.th}>Product discussed</th>
                <th style={styles.th}>Inferred Sentiment</th>
                <th style={styles.th}>AI Summary</th>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {allInteractions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={styles.emptyCell}>
                    No interactions logged. Go to the "Log Interaction" tab to add one!
                  </td>
                </tr>
              ) : (
                allInteractions.map((record) => (
                  <tr key={record.id} className="dashboard-tr">
                    <td style={styles.td}>
                      <strong>{record.doctorName}</strong>
                    </td>
                    <td style={styles.td}>
                      <span style={{ fontSize: '13px', color: '#1e293b' }}>{record.hospital}</span><br />
                      <span style={{ fontSize: '11px', color: '#64748b' }}>{record.specialty}</span>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.productBadge}>{record.products || 'OncoBoost'}</span>
                    </td>
                    <td style={styles.td}>
                      <span className={`badge badge-${record.sentiment === 'Positive' ? 'low' : record.sentiment === 'Negative' ? 'high' : 'medium'}`}>
                        {record.sentiment || 'Neutral'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <p style={styles.summaryText}>{record.summary || record.notes}</p>
                    </td>
                    <td style={styles.td}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {new Date(record.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.actions}>
                        <button 
                          className="dashboard-action-btn" 
                          title="View Details"
                          onClick={() => setViewingRecord(record)}
                        >
                          <Eye size={16} color="#64748b" />
                        </button>
                        <button 
                          className="dashboard-action-btn" 
                          title="Edit interaction notes"
                          onClick={() => startEdit(record)}
                        >
                          <Edit size={16} color="#2563eb" />
                        </button>
                        <button 
                          className="dashboard-action-btn" 
                          title="Delete interaction"
                          onClick={() => handleDelete(record.id)}
                        >
                          <Trash2 size={16} color="#ef4444" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editing Dialog Modal */}
      {editingId && (
        <div style={styles.modalOverlay}>
          <div className="glass-panel" style={styles.modalContent}>
            <h3 style={styles.modalTitle}>Quick Update Interaction</h3>
            <form onSubmit={handleUpdateSubmit} style={styles.modalForm}>
              <div className="form-group">
                <label className="form-label">Update Discussion Notes</label>
                <textarea 
                  className="form-textarea" 
                  rows={4}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Duration (Minutes)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={editDuration}
                  onChange={(e) => setEditDuration(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-select"
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value)}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div style={styles.modalButtons}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Viewing Details Dialog Modal */}
      {viewingRecord && (
        <div style={styles.modalOverlay}>
          <div className="glass-panel" style={styles.modalContent}>
            <h3 style={styles.modalTitle}>Interaction Full Details</h3>
            
            <div style={styles.detailsGrid}>
              <div style={styles.detailRow}>
                <strong>Doctor Name:</strong>
                <span>{viewingRecord.doctorName} ({viewingRecord.specialty})</span>
              </div>
              <div style={styles.detailRow}>
                <strong>Hospital:</strong>
                <span>{viewingRecord.hospital}</span>
              </div>
              <div style={styles.detailRow}>
                <strong>Product Discussed:</strong>
                <span>{viewingRecord.products || 'OncoBoost'}</span>
              </div>
              <div style={styles.detailRow}>
                <strong>Sentiment Rating:</strong>
                <span className={`badge badge-${viewingRecord.sentiment === 'Positive' ? 'low' : viewingRecord.sentiment === 'Negative' ? 'high' : 'medium'}`}>
                  {viewingRecord.sentiment || 'Neutral'}
                </span>
              </div>
              <div style={styles.detailRow}>
                <strong>Interaction Date:</strong>
                <span>{new Date(viewingRecord.date).toLocaleString()}</span>
              </div>
              
              <div style={styles.divider} />
              
              <div style={styles.notesBlock}>
                <strong>Original Representative Notes:</strong>
                <p style={styles.notesText}>{viewingRecord.notes}</p>
              </div>

              <div style={styles.notesBlock}>
                <strong>AI-Generated Clinical Summary:</strong>
                <p style={styles.summaryHighlight}>{viewingRecord.summary || "No summary generated yet."}</p>
              </div>
            </div>

            <div style={{ ...styles.modalButtons, marginTop: '24px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setViewingRecord(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column'
  },
  header: {
    fontSize: '24px',
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: '6px'
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748b',
    marginBottom: '24px'
  },
  statsRow: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap'
  },
  statCard: {
    flex: '1 1 220px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px'
  },
  iconBg: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  statInfo: {
    display: 'flex',
    flexDirection: 'column'
  },
  statTitle: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#64748b'
  },
  statVal: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#0f172a',
    marginTop: '4px'
  },
  tableHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '12px'
  },
  tableTitle: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#0f172a'
  },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    padding: '8px 12px',
    borderRadius: '8px',
    width: '320px'
  },
  searchInput: {
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: '14px',
    color: '#1e293b',
    width: '100%'
  },
  tableWrapper: {
    overflowX: 'auto',
    width: '100%'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  thRow: {
    borderBottom: '2px solid #e2e8f0'
  },
  th: {
    padding: '12px 16px',
    fontSize: '13px',
    fontWeight: 600,
    color: '#64748b'
  },

  td: {
    padding: '16px',
    fontSize: '14px',
    color: '#334155',
    verticalAlign: 'middle'
  },
  productBadge: {
    backgroundColor: '#eff6ff',
    color: '#2563eb',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '4px',
    fontWeight: 500
  },
  summaryText: {
    maxWidth: '240px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    fontSize: '13px',
    color: '#64748b'
  },
  actions: {
    display: 'flex',
    gap: '8px'
  },

  emptyCell: {
    padding: '40px',
    textAlign: 'center',
    color: '#64748b',
    fontStyle: 'italic'
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#fef2f2',
    color: '#ef4444',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '14px'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modalContent: {
    width: '90%',
    maxWidth: '540px',
    backgroundColor: 'white',
    borderRadius: '16px',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#0f172a',
    marginBottom: '16px'
  },
  modalForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  modalButtons: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '16px'
  },
  detailsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: '8px'
  },
  notesBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  notesText: {
    fontSize: '13px',
    color: '#475569',
    backgroundColor: '#f8fafc',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    lineHeight: '1.4'
  },
  summaryHighlight: {
    fontSize: '13px',
    color: '#1e3a8a',
    backgroundColor: '#eff6ff',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #bfdbfe',
    lineHeight: '1.4',
    fontStyle: 'italic'
  },
  divider: {
    height: '1px',
    backgroundColor: '#e2e8f0'
  }
};
