import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, Users, Landmark, AlertTriangle, MessageSquare, 
  BarChart, LogOut, FileText, UserPlus, Clipboard, ShieldAlert, CheckCircle, RefreshCw, Eye
} from 'lucide-react';
import api from '../api';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [stations, setStations] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const loggedInUser = JSON.parse(localStorage.getItem('sps_user') || '{}');

  // Assignment states
  const [assigningCmpId, setAssigningCmpId] = useState(null);
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');

  // Shift Scheduling States
  const [shifts, setShifts] = useState([]);
  const [schedulingOfficerId, setSchedulingOfficerId] = useState(null);
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');
  const [shiftError, setShiftError] = useState('');
  const [shiftSuccess, setShiftSuccess] = useState('');

  // Public Alerts States
  const [alerts, setAlerts] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [alertForm, setAlertForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    type: 'emergency'
  });
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertError, setAlertError] = useState('');
  const [alertSuccess, setAlertSuccess] = useState('');

  // Stats Analytics state
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadTabContent();
  }, [activeTab]);

  const loadTabContent = () => {
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'officers') {
      fetchOfficers();
      fetchShifts();
    }
    if (activeTab === 'stations') fetchStations();
    if (activeTab === 'complaints') {
      fetchComplaints();
      fetchOfficers(); // needed for assignment
    }
    if (activeTab === 'alerts') fetchAlerts();
    if (activeTab === 'analytics') fetchStats();
    if (activeTab === 'feedback') fetchFeedbacks();
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data || []);
    } catch (e) {
      console.error('Failed to load users', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchOfficers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/stations/officers');
      setOfficers(res.data || []);
    } catch (e) {
      console.error('Failed to load officers', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/stations');
      setStations(res.data || []);
    } catch (e) {
      console.error('Failed to load stations', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints/all');
      setComplaints(res.data || []);
    } catch (e) {
      console.error('Failed to load complaints', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchShifts = async () => {
    try {
      const res = await api.get('/stations/schedules');
      setShifts(res.data || []);
    } catch (e) {
      console.error('Failed to load shifts', e);
    }
  };

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/alerts');
      setAlerts(res.data || []);
    } catch (e) {
      console.error('Failed to load alerts', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/feedback');
      setFeedbacks(res.data || []);
    } catch (e) {
      console.error('Failed to load feedbacks', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/stats');
      setStats(res.data);
    } catch (e) {
      console.error('Failed to load stats', e);
    } finally {
      setLoading(false);
    }
  };

  const submitAlert = async (e) => {
    e.preventDefault();
    setAlertError('');
    setAlertSuccess('');
    setAlertSubmitting(true);

    if (!alertForm.title || !alertForm.description) {
      setAlertError('Title and description are required.');
      setAlertSubmitting(false);
      return;
    }

    try {
      await api.post('/alerts', alertForm);
      setAlertSuccess('Public safety alert broadcasted successfully!');
      setAlertForm({
        title: '',
        description: '',
        priority: 'medium',
        type: 'emergency'
      });
      fetchAlerts();
    } catch (err) {
      console.error(err);
      setAlertError(err.response?.data?.error || 'Failed to broadcast alert.');
    } finally {
      setAlertSubmitting(false);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    if (!window.confirm('Are you sure you want to delete this alert?')) return;
    try {
      await api.delete(`/alerts/${alertId}`);
      fetchAlerts();
    } catch (err) {
      console.error(err);
      alert('Failed to delete alert.');
    }
  };

  const submitShiftSchedule = async (e) => {
    e.preventDefault();
    setShiftError('');
    setShiftSuccess('');

    if (!schedulingOfficerId || !shiftStart || !shiftEnd) {
      setShiftError('All fields are required.');
      return;
    }

    try {
      await api.post('/stations/schedules', {
        officer_id: schedulingOfficerId,
        shift_start: shiftStart,
        shift_end: shiftEnd,
        notes: shiftNotes
      });
      
      setShiftSuccess('Duty shift scheduled successfully!');
      setShiftStart('');
      setShiftEnd('');
      setShiftNotes('');
      
      setTimeout(() => {
        setSchedulingOfficerId(null);
        fetchShifts();
      }, 1000);
    } catch (err) {
      console.error(err);
      setShiftError(err.response?.data?.error || 'Failed to schedule shift.');
    }
  };

  const handleAssignComplaint = async (cmpId) => {
    setAssignError('');
    setAssignSuccess('');
    if (!selectedOfficerId) {
      setAssignError('Please select an officer to assign.');
      return;
    }

    try {
      await api.post(`/complaints/${cmpId}/assign`, {
        officer_id: parseInt(selectedOfficerId)
      });
      setAssignSuccess('Complaint successfully assigned to officer!');
      setTimeout(() => {
        setAssigningCmpId(null);
        setSelectedOfficerId('');
        fetchComplaints();
      }, 1000);
    } catch (err) {
      console.error(err);
      setAssignError(err.response?.data?.error || 'Assignment failed.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sps_token');
    localStorage.removeItem('sps_user');
    navigate('/login');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'assigned':
        return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
      case 'resolved':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-police-dark text-gray-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-police-navy border-r border-white/5 flex flex-col justify-between shrink-0">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <Shield className="h-7 w-7 text-police-gold" />
            <div>
              <h1 className="text-sm font-bold text-white uppercase tracking-wider">Nagpur Police</h1>
              <p className="text-[10px] text-red-400 uppercase tracking-widest font-semibold font-mono">System HQ Admin</p>
            </div>
          </div>

          <div className="mb-4 text-xs font-semibold text-gray-400 uppercase tracking-widest px-2">Administration</div>
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('users')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'users' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <Users className="h-4 w-4" /> User Registry
            </button>
            <button
              onClick={() => setActiveTab('officers')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'officers' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <Users className="h-4 w-4" /> Officer Registry
            </button>
            <button
              onClick={() => setActiveTab('stations')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'stations' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <Landmark className="h-4 w-4" /> Police Stations
            </button>
            <button
              onClick={() => setActiveTab('complaints')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'complaints' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <MessageSquare className="h-4 w-4" /> Complaint Monitoring
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'alerts' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <AlertTriangle className="h-4 w-4" /> Public Alerts
            </button>
            <button
              onClick={() => setActiveTab('feedback')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'feedback' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <MessageSquare className="h-4 w-4" /> Feedback Logs
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'analytics' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <BarChart className="h-4 w-4" /> Global Analytics
            </button>
          </nav>
        </div>

        {/* User profile footer */}
        <div className="p-6 border-t border-white/5 flex items-center justify-between">
          <div className="truncate pr-2">
            <p className="text-xs font-bold text-white truncate">{loggedInUser.full_name || 'Admin HQ'}</p>
            <p className="text-[10px] text-red-400 font-mono truncate">{loggedInUser.role?.toUpperCase() || 'ROOT'}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Log Out"
            className="p-1.5 rounded-lg text-gray-400 hover:bg-white/5 hover:text-red-400 transition-colors shrink-0"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 flex flex-col justify-between">
        <div>
          <header className="flex justify-between items-center border-b border-white/5 pb-4 mb-6">
            <h2 className="text-xl font-bold uppercase text-white tracking-wide">
              {activeTab === 'users' && 'Citizen Account Directory'}
              {activeTab === 'officers' && 'Nagpur Police Officer Registry'}
              {activeTab === 'stations' && 'Nagpur Police Station Jurisdictions'}
              {activeTab === 'complaints' && 'Civic Complaints Assignment Monitoring'}
              {activeTab === 'alerts' && 'Public Emergency Broadcast Board'}
              {activeTab === 'feedback' && 'Service Quality satisfaction records'}
              {activeTab === 'analytics' && 'Global Public Safety Analytics'}
            </h2>
            <span className="text-xs bg-red-500/10 px-3 py-1 rounded text-red-400 border border-red-500/30 font-semibold capitalize font-mono">
              Role: Administrator
            </span>
          </header>

          {/* Tab Router Content */}
          {activeTab === 'users' && (
            <div className="glass-panel rounded-xl overflow-hidden animate-fadeIn">
              <div className="p-4 border-b border-white/5 bg-police-navy/40 flex justify-between items-center">
                <h3 className="text-xs font-bold text-white uppercase tracking-widest">Registered User Accounts</h3>
              </div>
              {loading ? (
                <div className="p-10 text-center font-semibold text-gray-400">Loading citizen directory...</div>
              ) : users.length === 0 ? (
                <div className="p-10 text-center text-gray-500">No users found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                      <tr>
                        <th className="p-3">User ID</th>
                        <th className="p-3">Full Name</th>
                        <th className="p-3">Username</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Phone</th>
                        <th className="p-3">Role</th>
                        <th className="p-3 text-right">Created At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users.map(u => (
                        <tr key={u.id} className="hover:bg-white/5 transition-colors">
                          <td className="p-3 text-gray-400">{u.id}</td>
                          <td className="p-3 text-white font-semibold">{u.full_name}</td>
                          <td className="p-3 font-mono text-gray-300">{u.username}</td>
                          <td className="p-3 text-gray-300">{u.email}</td>
                          <td className="p-3 text-gray-400">{u.phone || 'N/A'}</td>
                          <td className="p-3">
                            <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                              u.role === 'admin' ? 'bg-red-500/20 text-red-300' : u.role === 'officer' ? 'bg-police-gold/20 text-police-gold' : 'bg-police-light/20 text-police-light'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="p-3 text-right text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'officers' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Officer registry table */}
              <div className="glass-panel rounded-xl overflow-hidden">
                <div className="p-4 border-b border-white/5 bg-police-navy/40 flex justify-between items-center">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest">Active Duty Officers Registry</h3>
                </div>
                {loading ? (
                  <div className="p-10 text-center font-semibold text-gray-400">Loading officer records...</div>
                ) : officers.length === 0 ? (
                  <div className="p-10 text-center text-gray-500">No officers found in database.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Rank</th>
                          <th className="p-3">Department</th>
                          <th className="p-3">Assigned Division</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {officers.map(o => (
                          <tr key={o.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-3 text-gray-400 font-mono">{o.id}</td>
                            <td className="p-3 text-white font-semibold">{o.user?.full_name}</td>
                            <td className="p-3 text-police-gold font-mono">{o.rank}</td>
                            <td className="p-3 text-gray-300">{o.department}</td>
                            <td className="p-3 text-gray-300">{o.police_station_name}</td>
                            <td className="p-3">
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
                                {o.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => {
                                  setSchedulingOfficerId(o.id);
                                  setShiftError('');
                                  setShiftSuccess('');
                                }}
                                className="bg-police-steel hover:bg-police-steel/80 text-white font-bold px-2.5 py-1.5 rounded text-[10px] active:scale-95 transition-all"
                              >
                                Schedule Shift
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Duty schedules registry table */}
              <div className="glass-panel rounded-xl overflow-hidden">
                <div className="p-4 border-b border-white/5 bg-police-navy/40">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest">Duty Shifts History & Scheduler Logs</h3>
                </div>
                {shifts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-gray-500">No shifts scheduled. Click "Schedule Shift" above to allocate duties.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                        <tr>
                          <th className="p-3">Officer Name</th>
                          <th className="p-3">Division</th>
                          <th className="p-3">Shift Start</th>
                          <th className="p-3">Shift End</th>
                          <th className="p-3">Duty Status</th>
                          <th className="p-3 text-right">Shift Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {shifts.map(s => (
                          <tr key={s.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-3 text-white font-bold">{s.officer_name} ({s.officer_rank})</td>
                            <td className="p-3 text-gray-300 font-mono">{s.police_station_name}</td>
                            <td className="p-3 text-gray-300">{new Date(s.shift_start).toLocaleString()}</td>
                            <td className="p-3 text-gray-300">{new Date(s.shift_end).toLocaleString()}</td>
                            <td className="p-3">
                              <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                                s.status === 'assigned'
                                  ? 'bg-blue-500/10 text-blue-400'
                                  : s.status === 'active'
                                  ? 'bg-amber-500/10 text-amber-400 animate-pulse'
                                  : 'bg-emerald-500/10 text-emerald-400'
                              }`}>
                                {s.status}
                              </span>
                            </td>
                            <td className="p-3 text-right text-gray-400 max-w-xs truncate">{s.notes || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'stations' && (
            <div className="glass-panel rounded-xl overflow-hidden animate-fadeIn">
              <div className="p-4 border-b border-white/5 bg-police-navy/40">
                <h3 className="text-xs font-bold text-white uppercase tracking-widest">Nagpur Police Divisions</h3>
              </div>
              {loading ? (
                <div className="p-10 text-center font-semibold text-gray-400">Loading divisions...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                      <tr>
                        <th className="p-3">Station Name</th>
                        <th className="p-3">Address</th>
                        <th className="p-3">Contact</th>
                        <th className="p-3">Email</th>
                        <th className="p-3 text-right">Coordinates (Lat, Lng)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {stations.map(s => (
                        <tr key={s.id} className="hover:bg-white/5 transition-colors">
                          <td className="p-3 text-white font-bold">{s.name}</td>
                          <td className="p-3 text-gray-300">{s.address}</td>
                          <td className="p-3 text-gray-300">{s.contact_number}</td>
                          <td className="p-3 text-police-light">{s.email}</td>
                          <td className="p-3 text-right font-mono text-gray-400">{s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-400">Monitor all registered and anonymous citizen complaints and assign division officers.</p>
                <button
                  onClick={fetchComplaints}
                  className="btn-secondary py-1.5 px-3 flex items-center gap-1 text-xs font-bold"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh Complaints
                </button>
              </div>

              <div className="glass-panel rounded-xl overflow-hidden">
                {loading ? (
                  <div className="p-10 text-center font-semibold text-gray-400">Loading complaints register...</div>
                ) : complaints.length === 0 ? (
                  <div className="p-10 text-center text-gray-500">No complaints registered in system.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                        <tr>
                          <th className="p-3">Ticket ID</th>
                          <th className="p-3">Category</th>
                          <th className="p-3">Filer / Victim</th>
                          <th className="p-3">Description</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Assigned Investigator</th>
                          <th className="p-3 text-right">Assign Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {complaints.map(c => (
                          <tr key={c.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-3 font-mono font-bold text-white">{c.complaint_number}</td>
                            <td className="p-3 text-white font-semibold">{c.category}</td>
                            <td className="p-3 text-gray-300">{c.is_anonymous ? 'Anonymous (Protected)' : c.citizen_name}</td>
                            <td className="p-3 text-gray-400 max-w-xs truncate">{c.description}</td>
                            <td className="p-3">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${getStatusColor(c.status)}`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="p-3 text-police-gold font-semibold font-mono">{c.assigned_officer_name}</td>
                            <td className="p-3 text-right">
                              {c.status !== 'resolved' ? (
                                <button
                                  onClick={() => {
                                    setAssigningCmpId(c.id);
                                    setSelectedOfficerId(c.assigned_officer_id || '');
                                    setAssignError('');
                                    setAssignSuccess('');
                                  }}
                                  className="bg-police-steel hover:bg-police-steel/80 text-white px-3 py-1.5 rounded font-bold text-[11px]"
                                >
                                  Assign Officer
                                </button>
                              ) : (
                                <span className="text-gray-500 italic pr-3">Case Resolved</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Alert Broadcast Wizard */}
                <div className="glass-panel p-6 rounded-xl space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                    Broadcast Safety Alert
                  </h3>
                  
                  {alertError && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded p-2.5">
                      {alertError}
                    </div>
                  )}

                  {alertSuccess && (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded p-2.5">
                      {alertSuccess}
                    </div>
                  )}

                  <form onSubmit={submitAlert} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Alert Title
                      </label>
                      <input
                        type="text"
                        value={alertForm.title}
                        onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
                        placeholder="e.g. Traffic Diversion Sitabuldi"
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Alert Type
                      </label>
                      <select
                        value={alertForm.type}
                        onChange={(e) => setAlertForm({ ...alertForm, type: e.target.value })}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                      >
                        <option value="emergency">Emergency / Alert</option>
                        <option value="traffic">Traffic Diversion</option>
                        <option value="weather">Extreme Weather</option>
                        <option value="event">Public Gathering</option>
                        <option value="missing">Missing Person Alert</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Priority Level
                      </label>
                      <select
                        value={alertForm.priority}
                        onChange={(e) => setAlertForm({ ...alertForm, priority: e.target.value })}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority / Urgent</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Description / Content
                      </label>
                      <textarea
                        value={alertForm.description}
                        onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })}
                        placeholder="Provide details about locations, safe routes, timeline..."
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50 min-h-[100px]"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={alertSubmitting}
                      className="w-full btn-primary text-xs uppercase font-bold py-2.5 active:scale-95 transition-all"
                    >
                      {alertSubmitting ? 'Broadcasting...' : 'Broadcast Alert'}
                    </button>
                  </form>
                </div>

                {/* Alerts Roster Registry */}
                <div className="lg:col-span-2 glass-panel rounded-xl overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="p-4 border-b border-white/5 bg-police-navy/40">
                      <h3 className="text-xs font-bold text-white uppercase tracking-widest">Active Safety Bulletins</h3>
                    </div>
                    {alerts.length === 0 ? (
                      <div className="p-8 text-center text-xs text-gray-500">No active bulletins posted. Use the wizard to broadcast one.</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                            <tr>
                              <th className="p-3">Title</th>
                              <th className="p-3">Type</th>
                              <th className="p-3">Priority</th>
                              <th className="p-3">Broadcast Date</th>
                              <th className="p-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {alerts.map(a => (
                              <tr key={a.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-3 text-white font-bold max-w-xs truncate" title={a.description}>{a.title}</td>
                                <td className="p-3 text-gray-300 font-mono capitalize">{a.type}</td>
                                <td className="p-3">
                                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                                    a.priority === 'high'
                                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                      : a.priority === 'medium'
                                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                      : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                  }`}>
                                    {a.priority}
                                  </span>
                                </td>
                                <td className="p-3 text-gray-400">{new Date(a.created_at).toLocaleString()}</td>
                                <td className="p-3 text-right">
                                  <button
                                    onClick={() => handleDeleteAlert(a.id)}
                                    className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 font-bold px-2 py-1 rounded text-[10px]"
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6 animate-fadeIn">
              {stats ? (
                <>
                  {/* Grid of Key Performance Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="glass-panel p-4 rounded-xl text-center">
                      <span className="text-gray-500 uppercase tracking-widest font-bold text-[9px] block mb-1">Total Crimes Map Logs</span>
                      <span className="text-xl font-black text-white font-mono">{Object.values(stats.crimes).reduce((a, b) => a + b, 0)}</span>
                    </div>
                    <div className="glass-panel p-4 rounded-xl text-center">
                      <span className="text-gray-500 uppercase tracking-widest font-bold text-[9px] block mb-1">Total FIR Folders Filed</span>
                      <span className="text-xl font-black text-police-light font-mono">{Object.values(stats.firs).reduce((a, b) => a + b, 0)}</span>
                    </div>
                    <div className="glass-panel p-4 rounded-xl text-center">
                      <span className="text-gray-500 uppercase tracking-widest font-bold text-[9px] block mb-1">Complaint Box Count</span>
                      <span className="text-xl font-black text-police-gold font-mono">{Object.values(stats.complaints).reduce((a, b) => a + b, 0)}</span>
                    </div>
                    <div className="glass-panel p-4 rounded-xl text-center">
                      <span className="text-gray-500 uppercase tracking-widest font-bold text-[9px] block mb-1">Satisfied Citizens</span>
                      <span className="text-xl font-black text-emerald-400 font-mono">
                        {(stats.feedback?.Excellent || 0) + (stats.feedback?.Good || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Grid of Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Crimes Bar Chart */}
                    <div className="glass-panel p-5 rounded-xl h-[320px] flex flex-col justify-between">
                      <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2 mb-3">
                        Crime Frequency by Category
                      </h3>
                      <div className="flex-1 relative">
                        <Bar
                          data={{
                            labels: Object.keys(stats.crimes),
                            datasets: [
                              {
                                label: 'Reports Count',
                                data: Object.values(stats.crimes),
                                backgroundColor: [
                                  'rgba(239, 68, 68, 0.7)',
                                  'rgba(249, 115, 22, 0.7)',
                                  'rgba(234, 179, 8, 0.7)',
                                  'rgba(59, 130, 246, 0.7)',
                                  'rgba(168, 85, 247, 0.7)',
                                  'rgba(91, 192, 190, 0.7)'
                                ],
                                borderWidth: 0,
                                borderRadius: 4
                              }
                            ]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { display: false } },
                            scales: {
                              x: { ticks: { color: '#9CA3AF', font: { size: 9 } }, grid: { display: false } },
                              y: { ticks: { color: '#9CA3AF', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.05)' } }
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* FIR Status Doughnut Chart */}
                    <div className="glass-panel p-5 rounded-xl h-[320px] flex flex-col justify-between">
                      <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2 mb-3">
                        FIR Legal Case Status distribution
                      </h3>
                      <div className="flex-1 relative">
                        <Doughnut
                          data={{
                            labels: Object.keys(stats.firs).map(k => k.replace('_', ' ').toUpperCase()),
                            datasets: [
                              {
                                data: Object.values(stats.firs),
                                backgroundColor: [
                                  'rgba(59, 130, 246, 0.7)',
                                  'rgba(249, 115, 22, 0.7)',
                                  'rgba(168, 85, 247, 0.7)',
                                  'rgba(16, 185, 129, 0.7)'
                                ],
                                borderWidth: 0
                              }
                            ]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: {
                                position: 'right',
                                labels: { color: '#D1D5DB', font: { size: 9 } }
                              }
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* Complaint Status Doughnut */}
                    <div className="glass-panel p-5 rounded-xl h-[320px] flex flex-col justify-between">
                      <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2 mb-3">
                        Complaint Resolution Pipeline
                      </h3>
                      <div className="flex-1 relative">
                        <Doughnut
                          data={{
                            labels: Object.keys(stats.complaints).map(k => k.toUpperCase()),
                            datasets: [
                              {
                                data: Object.values(stats.complaints),
                                backgroundColor: [
                                  'rgba(239, 68, 68, 0.7)',
                                  'rgba(234, 179, 8, 0.7)',
                                  'rgba(16, 185, 129, 0.7)'
                                ],
                                borderWidth: 0
                              }
                            ]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: {
                                position: 'right',
                                labels: { color: '#D1D5DB', font: { size: 9 } }
                              }
                            }
                          }}
                        />
                      </div>
                    </div>

                    {/* Feedback Ratings Bar */}
                    <div className="glass-panel p-5 rounded-xl h-[320px] flex flex-col justify-between">
                      <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2 mb-3">
                        Citizen Feedback Service Ratings
                      </h3>
                      <div className="flex-1 relative">
                        <Bar
                          data={{
                            labels: Object.keys(stats.feedback),
                            datasets: [
                              {
                                label: 'Rating Frequency',
                                data: Object.values(stats.feedback),
                                backgroundColor: [
                                  'rgba(16, 185, 129, 0.7)',
                                  'rgba(59, 130, 246, 0.7)',
                                  'rgba(249, 115, 22, 0.7)',
                                  'rgba(239, 68, 68, 0.7)'
                                ],
                                borderWidth: 0,
                                borderRadius: 4
                              }
                            ]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { display: false } },
                            scales: {
                              x: { ticks: { color: '#9CA3AF', font: { size: 9 } }, grid: { display: false } },
                              y: { ticks: { color: '#9CA3AF', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.05)' } }
                            }
                          }}
                        />
                      </div>
                    </div>

                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-xs text-gray-500">Loading department statistics logs...</div>
              )}
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-md font-bold text-white uppercase tracking-wider">
                    Citizen Service Quality Records
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium">
                    Real-time monitoring of citizen satisfaction reviews for resolved cases and general services.
                  </p>
                </div>
                <div className="bg-police-steel/20 border border-police-steel/45 text-police-light px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider">
                  Total Reviews: {feedbacks.length}
                </div>
              </div>

              {loading ? (
                <div className="p-8 text-center text-xs text-gray-500">Loading citizen satisfaction reviews...</div>
              ) : feedbacks.length === 0 ? (
                <div className="bg-police-navy/10 rounded-xl border border-white/5 p-12 text-center">
                  <MessageSquare className="h-10 w-10 text-gray-500 mx-auto mb-3 animate-pulse" />
                  <p className="text-xs text-gray-400">No citizen feedback records registered yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {feedbacks.map((f) => (
                    <div key={f.id} className="glass-panel hover:border-police-steel/30 p-5 rounded-xl flex flex-col justify-between transition-all duration-300">
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="text-gray-400 text-[10px] uppercase font-mono tracking-wider block">Submitted By</span>
                            <span className="font-bold text-white text-xs">{f.citizen_name || 'Anonymous Citizen'}</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            f.rating === 'Excellent' ? 'bg-emerald-500/20 text-emerald-300' :
                            f.rating === 'Good' ? 'bg-blue-500/20 text-blue-300' :
                            f.rating === 'Average' ? 'bg-yellow-500/20 text-yellow-300' :
                            'bg-red-500/20 text-red-300'
                          }`}>
                            ⭐ {f.rating}
                          </span>
                        </div>

                        <div className="bg-white/5 border border-white/5 rounded-lg p-3 my-2 text-xs">
                          <span className="text-[9px] uppercase tracking-wider text-police-gold font-bold block mb-1">
                            {f.feedback_type === 'fir' ? 'FIR Review' : f.feedback_type === 'complaint' ? 'Complaint Review' : 'General Safety'}
                            {f.reference_id && ` (Ref ID: #${f.reference_id})`}
                          </span>
                          <p className="text-gray-200 leading-relaxed italic">"{f.review_text}"</p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[9px] text-gray-500 mt-2 border-t border-white/5 pt-2 font-mono">
                        <span>Record ID: #CF-{f.id}</span>
                        <span>{new Date(f.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Assignment Dialog Modal */}
        {assigningCmpId && (
          <div className="fixed inset-0 bg-police-dark/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-panel-glow w-full max-w-md rounded-xl p-6 border-police-light/20 relative">
              <h3 className="text-md font-bold text-white border-b border-white/5 pb-2 mb-4">
                Assign Investigator to Complaint
              </h3>

              {assignError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded p-2.5 mb-3">
                  {assignError}
                </div>
              )}

              {assignSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded p-2.5 mb-3">
                  {assignSuccess}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                    Select Active Officer
                  </label>
                  <select
                    value={selectedOfficerId}
                    onChange={(e) => setSelectedOfficerId(e.target.value)}
                    className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                  >
                    <option value="">-- Select Officer --</option>
                    {officers.map(o => (
                      <option key={o.id} value={o.id}>
                        {o.user?.full_name} ({o.rank} - {o.police_station_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setAssigningCmpId(null)}
                    className="w-1/2 btn-secondary text-xs uppercase font-bold py-2"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleAssignComplaint(assigningCmpId)}
                    className="w-1/2 btn-primary text-xs uppercase font-bold py-2"
                  >
                    Assign Task
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Duty Scheduling Modal */}
        {schedulingOfficerId && (
          <div className="fixed inset-0 bg-police-dark/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-panel-glow w-full max-w-md rounded-xl p-6 border-police-light/20 relative">
              <h3 className="text-md font-bold text-white border-b border-white/5 pb-2 mb-4">
                Schedule Duty Shift
              </h3>

              {shiftError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded p-2.5 mb-3">
                  {shiftError}
                </div>
              )}

              {shiftSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded p-2.5 mb-3">
                  {shiftSuccess}
                </div>
              )}

              <form onSubmit={submitShiftSchedule} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                    Officer
                  </label>
                  <div className="text-sm text-police-gold font-semibold">
                    {officers.find(o => o.id === schedulingOfficerId)?.user?.full_name || `Officer #${schedulingOfficerId}`}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                    Shift Start Time
                  </label>
                  <input
                    type="datetime-local"
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                    className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                    Shift End Time
                  </label>
                  <input
                    type="datetime-local"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                    className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                    Duty Remarks / Instructions
                  </label>
                  <textarea
                    value={shiftNotes}
                    onChange={(e) => setShiftNotes(e.target.value)}
                    className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50 min-h-[80px]"
                    placeholder="Enter patrol coordinates, duties, specific notes..."
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSchedulingOfficerId(null)}
                    className="w-1/2 btn-secondary text-xs uppercase font-bold py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 btn-primary text-xs uppercase font-bold py-2"
                  >
                    Save Schedule
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
