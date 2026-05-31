import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, Settings, Users, Phone, Globe,
  TrendingUp, Clock, CheckCircle, XCircle, AlertTriangle,
  RefreshCw, ExternalLink, ChevronRight, Edit3, Save, Plus,
  Trash2, BarChart3, Activity, Bell
} from 'lucide-react';
import './AdminDashboard.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const LANGUAGE_NAMES = {
  'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'te-IN': 'Telugu',
  'mr-IN': 'Marathi', 'ta-IN': 'Tamil', 'gu-IN': 'Gujarati',
  'ur-IN': 'Urdu', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam',
  'pa-IN': 'Punjabi', 'or-IN': 'Odia', 'en-IN': 'English',
};

const STATUS_CONFIG = {
  confirmed: { label: 'Confirmed', color: '#10b981', badge: 'badge-success', icon: <CheckCircle size={14} /> },
  cancelled: { label: 'Cancelled', color: '#ef4444', badge: 'badge-error', icon: <XCircle size={14} /> },
  completed: { label: 'Completed', color: '#3b82f6', badge: 'badge-info', icon: <CheckCircle size={14} /> },
  'no-show': { label: 'No Show', color: '#f59e0b', badge: 'badge-warning', icon: <AlertTriangle size={14} /> },
};

export default function AdminDashboard() {
  const { clinicId = 'demo-clinic' } = useParams();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingClinic, setEditingClinic] = useState(false);
  const [clinicForm, setClinicForm] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [filter, setFilter] = useState('all');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [apptRes, statsRes, clinicRes] = await Promise.all([
        fetch(`${API_URL}/api/appointments?clinicId=${clinicId}`),
        fetch(`${API_URL}/api/appointments/stats/${clinicId}`),
        fetch(`${API_URL}/api/clinics/${clinicId}`)
      ]);
      
      const apptData = await apptRes.json();
      const statsData = await statsRes.json();
      const clinicData = await clinicRes.json();
      
      setAppointments(apptData.data || []);
      setStats(statsData.data || {});
      setClinic(clinicData.data || {});
      setClinicForm(clinicData.data || {});
    } catch (err) {
      console.error('Failed to fetch data:', err);
      // Demo data fallback
      setAppointments(generateDemoAppointments());
      setStats(generateDemoStats());
      setClinic({ name: 'Sharma Clinic', doctors: [], services: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [clinicId]);

  const handleStatusChange = async (apptId, status) => {
    try {
      await fetch(`${API_URL}/api/appointments/${apptId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      fetchData();
    } catch (err) {
      // Update locally
      setAppointments(prev => prev.map(a => a.id === apptId ? { ...a, status } : a));
    }
  };

  const handleSaveClinic = async () => {
    setSaveStatus('saving');
    try {
      await fetch(`${API_URL}/api/clinics/${clinicId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clinicForm)
      });
      setClinic(clinicForm);
      setEditingClinic(false);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(''), 2000);
    } catch (err) {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(''), 2000);
    }
  };

  const filteredAppointments = appointments.filter(a => {
    if (filter === 'all') return true;
    return a.status === filter;
  });

  const statCards = [
    {
      title: 'Total Appointments',
      value: stats?.total || 0,
      icon: <Calendar size={20} />,
      color: '#10b981',
      desc: 'All time'
    },
    {
      title: "Today's Bookings",
      value: stats?.todayCount || 0,
      icon: <Clock size={20} />,
      color: '#3b82f6',
      desc: 'Booked today'
    },
    {
      title: 'Confirmed',
      value: stats?.confirmed || 0,
      icon: <CheckCircle size={20} />,
      color: '#10b981',
      desc: 'Active bookings'
    },
    {
      title: 'Cancelled',
      value: stats?.cancelled || 0,
      icon: <XCircle size={20} />,
      color: '#ef4444',
      desc: 'Need follow-up'
    },
  ];

  const langStats = stats?.byLanguage || {};
  const topLanguages = Object.entries(langStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const doctorStats = stats?.byDoctor || {};

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
    { id: 'appointments', label: 'Appointments', icon: <Calendar size={16} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={16} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ];

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-logo">
          <span>🎙️</span>
          <div>
            <div className="sidebar-brand">VoiceRx</div>
            <div className="sidebar-sub">Admin Panel</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`sidebar-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {activeTab === tab.id && <ChevronRight size={14} className="active-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="sidebar-item"
            onClick={() => window.open(`/call/${clinicId}`, '_blank')}
          >
            <ExternalLink size={16} />
            <span>Patient Portal</span>
          </button>
          <button className="sidebar-item" onClick={() => navigate('/')}>
            <Phone size={16} />
            <span>VoiceRx Home</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Top Bar */}
        <div className="admin-topbar">
          <div>
            <h2>{clinic?.name || 'Clinic Dashboard'}</h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {clinic?.address || 'AI Voice Receptionist Management'}
            </p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-ghost" onClick={fetchData} title="Refresh">
              <RefreshCw size={16} className={loading ? 'spin' : ''} />
            </button>
            <button
              className="btn btn-primary"
              onClick={() => window.open(`/call/${clinicId}`, '_blank')}
            >
              <Phone size={16} /> Patient Portal
            </button>
          </div>
        </div>

        <div className="admin-content">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="tab-content animate-fade-in-up">
              {/* Stat Cards */}
              <div className="stat-cards-grid">
                {statCards.map((card, i) => (
                  <div key={i} className="stat-card glass-card">
                    <div className="stat-card-header">
                      <div className="stat-card-icon" style={{ background: `${card.color}20`, color: card.color }}>
                        {card.icon}
                      </div>
                      <span className="stat-card-desc">{card.desc}</span>
                    </div>
                    <div className="stat-card-value" style={{ color: card.color }}>
                      {loading ? '—' : card.value}
                    </div>
                    <div className="stat-card-title">{card.title}</div>
                  </div>
                ))}
              </div>

              {/* Recent Appointments */}
              <div className="overview-grid">
                <div className="glass-card overview-card">
                  <div className="card-header">
                    <h3>Recent Appointments</h3>
                    <button className="btn btn-ghost btn-sm" onClick={() => setActiveTab('appointments')}>
                      View All <ChevronRight size={14} />
                    </button>
                  </div>
                  
                  {appointments.length === 0 ? (
                    <div className="empty-state">
                      <Calendar size={32} />
                      <p>No appointments yet</p>
                      <p style={{ fontSize: '0.8125rem' }}>Appointments booked via VoiceRx will appear here</p>
                    </div>
                  ) : (
                    <div className="appt-list">
                      {appointments.slice(0, 5).map(appt => (
                        <AppointmentRow key={appt.id} appt={appt} onStatusChange={handleStatusChange} compact />
                      ))}
                    </div>
                  )}
                </div>

                <div className="overview-right-col">
                  {/* Language Analytics */}
                  <div className="glass-card overview-card">
                    <div className="card-header">
                      <h3><Globe size={16} /> Languages Used</h3>
                    </div>
                    {topLanguages.length === 0 ? (
                      <div className="empty-state small">
                        <p>Language data will appear after calls</p>
                      </div>
                    ) : (
                      <div className="lang-stats">
                        {topLanguages.map(([code, count]) => {
                          const pct = Math.round((count / (stats?.total || 1)) * 100);
                          return (
                            <div key={code} className="lang-stat-row">
                              <span className="lang-stat-name">{LANGUAGE_NAMES[code] || code}</span>
                              <div className="lang-stat-bar">
                                <div className="lang-bar-fill" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="lang-stat-count">{count}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Doctor Stats */}
                  <div className="glass-card overview-card">
                    <div className="card-header">
                      <h3><Users size={16} /> By Doctor</h3>
                    </div>
                    {Object.keys(doctorStats).length === 0 ? (
                      <div className="empty-state small">
                        <p>Doctor stats will appear after bookings</p>
                      </div>
                    ) : (
                      <div className="doctor-stats">
                        {Object.entries(doctorStats).map(([doc, count]) => (
                          <div key={doc} className="doctor-stat-row">
                            <div className="doctor-avatar">{doc.charAt(0)}</div>
                            <div className="doctor-info">
                              <span className="doctor-name">{doc}</span>
                              <span className="doctor-count">{count} appointment{count > 1 ? 's' : ''}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* APPOINTMENTS TAB */}
          {activeTab === 'appointments' && (
            <div className="tab-content animate-fade-in-up">
              <div className="appt-toolbar">
                <h3>All Appointments ({filteredAppointments.length})</h3>
                <div className="filter-tabs">
                  {['all', 'confirmed', 'completed', 'cancelled', 'no-show'].map(f => (
                    <button
                      key={f}
                      className={`filter-tab ${filter === f ? 'active' : ''}`}
                      onClick={() => setFilter(f)}
                    >
                      {f === 'all' ? 'All' : STATUS_CONFIG[f]?.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-card appt-table-card">
                {filteredAppointments.length === 0 ? (
                  <div className="empty-state">
                    <Calendar size={48} />
                    <h4>No appointments found</h4>
                    <p>Appointments booked through VoiceRx will appear here</p>
                    <button
                      className="btn btn-primary"
                      onClick={() => window.open(`/call/${clinicId}`, '_blank')}
                    >
                      <Phone size={16} /> Try Patient Portal
                    </button>
                  </div>
                ) : (
                  <div className="appt-list full">
                    <div className="appt-list-header">
                      <span>Patient</span>
                      <span>Doctor</span>
                      <span>Date & Time</span>
                      <span>Reason</span>
                      <span>Language</span>
                      <span>Status</span>
                      <span>Actions</span>
                    </div>
                    {filteredAppointments.map(appt => (
                      <AppointmentRow key={appt.id} appt={appt} onStatusChange={handleStatusChange} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ANALYTICS TAB */}
          {activeTab === 'analytics' && (
            <div className="tab-content animate-fade-in-up">
              <div className="analytics-grid">
                <div className="glass-card analytics-card">
                  <h3><Globe size={18} /> Language Distribution</h3>
                  <div className="analytics-lang-grid">
                    {Object.entries(langStats).length === 0 ? (
                      <div className="empty-state small">
                        <p>Make some calls to see language analytics</p>
                      </div>
                    ) : Object.entries(langStats).map(([code, count]) => (
                      <div key={code} className="analytics-lang-item glass-card">
                        <div className="analytics-lang-name">{LANGUAGE_NAMES[code] || code}</div>
                        <div className="analytics-lang-value">{count}</div>
                        <div className="analytics-lang-label">calls</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card analytics-card">
                  <h3><Activity size={18} /> Appointment Overview</h3>
                  <div className="analytics-donut">
                    {stats && (
                      <div className="donut-stats">
                        {[
                          { label: 'Confirmed', value: stats.confirmed || 0, color: '#10b981' },
                          { label: 'Cancelled', value: stats.cancelled || 0, color: '#ef4444' },
                          { label: 'Total', value: stats.total || 0, color: '#3b82f6' },
                          { label: 'Today', value: stats.todayCount || 0, color: '#f59e0b' },
                        ].map((item, i) => (
                          <div key={i} className="donut-stat-item">
                            <div className="donut-stat-color" style={{ background: item.color }} />
                            <div>
                              <div className="donut-stat-value" style={{ color: item.color }}>{item.value}</div>
                              <div className="donut-stat-label">{item.label}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="glass-card analytics-card full-width">
                  <h3><TrendingUp size={18} /> VoiceRx Performance</h3>
                  <div className="performance-metrics">
                    {[
                      { label: 'AI Response Rate', value: '99.9%', icon: '⚡', desc: 'Powered by Gemini 2.5' },
                      { label: 'Languages Supported', value: '12', icon: '🌐', desc: 'Indian languages' },
                      { label: 'Avg Response Time', value: '<2s', icon: '⏱️', desc: 'GCP Speech + Gemini' },
                      { label: 'Uptime', value: '24/7', icon: '🟢', desc: 'Always available' },
                    ].map((m, i) => (
                      <div key={i} className="perf-metric glass-card">
                        <div className="perf-icon">{m.icon}</div>
                        <div className="perf-value">{m.value}</div>
                        <div className="perf-label">{m.label}</div>
                        <div className="perf-desc">{m.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="tab-content animate-fade-in-up">
              <div className="settings-grid">
                <div className="glass-card settings-card">
                  <div className="settings-header">
                    <h3>Clinic Information</h3>
                    <button
                      className={`btn ${editingClinic ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={editingClinic ? handleSaveClinic : () => setEditingClinic(true)}
                    >
                      {editingClinic ? (
                        <><Save size={14} /> {saveStatus === 'saving' ? 'Saving...' : 'Save Changes'}</>
                      ) : (
                        <><Edit3 size={14} /> Edit</>
                      )}
                    </button>
                  </div>
                  
                  {saveStatus === 'saved' && (
                    <div className="toast success" style={{ marginBottom: 16 }}>
                      <CheckCircle size={16} color="#10b981" /> Changes saved successfully!
                    </div>
                  )}

                  <div className="settings-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Clinic Name</label>
                        <input
                          className="form-input"
                          value={clinicForm?.name || ''}
                          onChange={e => setClinicForm(f => ({ ...f, name: e.target.value }))}
                          disabled={!editingClinic}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Phone Number</label>
                        <input
                          className="form-input"
                          value={clinicForm?.phone || ''}
                          onChange={e => setClinicForm(f => ({ ...f, phone: e.target.value }))}
                          disabled={!editingClinic}
                        />
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label className="form-label">Address</label>
                      <input
                        className="form-input"
                        value={clinicForm?.address || ''}
                        onChange={e => setClinicForm(f => ({ ...f, address: e.target.value }))}
                        disabled={!editingClinic}
                      />
                    </div>
                    
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Working Hours</label>
                        <input
                          className="form-input"
                          value={clinicForm?.timings || ''}
                          onChange={e => setClinicForm(f => ({ ...f, timings: e.target.value }))}
                          disabled={!editingClinic}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Emergency Number</label>
                        <input
                          className="form-input"
                          value={clinicForm?.emergencyNumber || ''}
                          onChange={e => setClinicForm(f => ({ ...f, emergencyNumber: e.target.value }))}
                          disabled={!editingClinic}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Doctors */}
                <div className="glass-card settings-card">
                  <div className="settings-header">
                    <h3>Doctors</h3>
                  </div>
                  <div className="doctors-list">
                    {(clinicForm?.doctors || []).map((doc, i) => (
                      <div key={i} className="doctor-row">
                        <div className="doctor-avatar-lg">{doc.name?.charAt(0) || 'D'}</div>
                        <div className="doctor-details">
                          <div className="doctor-name-lg">Dr. {doc.name}</div>
                          <div className="doctor-specialty">{doc.specialty}</div>
                          <div className="doctor-timing">{doc.timing}</div>
                        </div>
                        <span className={`badge ${doc.available ? 'badge-success' : 'badge-neutral'}`}>
                          {doc.available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Services */}
                <div className="glass-card settings-card">
                  <div className="settings-header">
                    <h3>Services Offered</h3>
                  </div>
                  <div className="services-grid">
                    {(clinicForm?.services || []).map((svc, i) => (
                      <div key={i} className="service-tag">
                        <CheckCircle size={12} color="#10b981" />
                        {svc}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Patient Portal Link */}
                <div className="glass-card settings-card portal-card">
                  <div className="portal-info">
                    <div className="portal-icon">🔗</div>
                    <div>
                      <h4>Patient Portal Link</h4>
                      <p>Share this link with patients. They can call VoiceRx directly from their browser.</p>
                      <div className="portal-link">
                        <code>{window.location.origin}/call/{clinicId}</code>
                        <button
                          className="btn btn-secondary"
                          onClick={() => navigator.clipboard.writeText(`${window.location.origin}/call/${clinicId}`)}
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Appointment Row Component
function AppointmentRow({ appt, onStatusChange, compact }) {
  const status = STATUS_CONFIG[appt.status] || STATUS_CONFIG['confirmed'];
  const lang = LANGUAGE_NAMES[appt.language] || appt.language || 'Unknown';
  const bookingTime = appt.bookedAt ? new Date(appt.bookedAt).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }) : 'N/A';

  if (compact) {
    return (
      <div className="appt-row compact">
        <div className="appt-patient-compact">
          <div className="appt-avatar">{appt.patientName?.charAt(0) || '?'}</div>
          <div>
            <div className="appt-name">{appt.patientName || 'Unknown'}</div>
            <div className="appt-time-small">{bookingTime}</div>
          </div>
        </div>
        <div className="appt-doctor-compact">{appt.doctor || 'General'}</div>
        <span className={`badge ${status.badge}`} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {status.icon} {status.label}
        </span>
      </div>
    );
  }

  return (
    <div className="appt-row full">
      <div className="appt-patient-cell">
        <div className="appt-avatar">{appt.patientName?.charAt(0) || '?'}</div>
        <div>
          <div className="appt-name">{appt.patientName || 'Unknown'}</div>
          <div className="appt-phone">{appt.phone || '—'}</div>
        </div>
      </div>
      <div className="appt-cell">{appt.doctor || 'General'}</div>
      <div className="appt-cell">
        <div>{appt.date || 'TBD'}</div>
        <div className="appt-time-small">{appt.time || '—'}</div>
      </div>
      <div className="appt-cell appt-reason">{appt.reason || '—'}</div>
      <div className="appt-cell">
        <span className="badge badge-neutral">{lang}</span>
      </div>
      <div className="appt-cell">
        <span className={`badge ${status.badge}`} style={{ display: 'flex', alignItems: 'center', gap: 4, width: 'fit-content' }}>
          {status.icon} {status.label}
        </span>
      </div>
      <div className="appt-cell appt-actions">
        <select
          className="status-select"
          value={appt.status}
          onChange={(e) => onStatusChange(appt.id, e.target.value)}
        >
          <option value="confirmed">Confirm</option>
          <option value="completed">Complete</option>
          <option value="cancelled">Cancel</option>
          <option value="no-show">No Show</option>
        </select>
      </div>
    </div>
  );
}

// Demo data generators for fallback
function generateDemoAppointments() {
  const names = ['Ramesh Kumar', 'Priya Sharma', 'Amit Patel', 'Sunita Verma', 'Rajesh Singh'];
  const doctors = ['Dr. Rajesh Sharma', 'Dr. Priya Verma', 'Dr. Amit Gupta'];
  const reasons = ['Fever', 'Check-up', 'Diabetes', 'Back pain', 'Cough'];
  const languages = ['hi-IN', 'en-IN', 'ta-IN', 'te-IN', 'mr-IN'];
  const statuses = ['confirmed', 'confirmed', 'completed', 'cancelled', 'confirmed'];

  return names.map((name, i) => ({
    id: `demo-${i}`,
    clinicId: 'demo-clinic',
    patientName: name,
    doctor: doctors[i % doctors.length],
    reason: reasons[i],
    date: '2025-06-01',
    time: `${9 + i}:00 AM`,
    status: statuses[i],
    language: languages[i],
    bookedAt: new Date(Date.now() - i * 3600000).toISOString(),
    phone: `98765432${i}0`
  }));
}

function generateDemoStats() {
  return {
    total: 5, confirmed: 3, cancelled: 1, todayCount: 2,
    byLanguage: { 'hi-IN': 2, 'en-IN': 1, 'ta-IN': 1, 'te-IN': 1 },
    byDoctor: { 'Dr. Rajesh Sharma': 3, 'Dr. Priya Verma': 2 }
  };
}
