import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, FileText, AlertOctagon, Map, Calendar, LogOut, 
  Eye, CheckCircle, Clock, Save, Edit, RefreshCw, HelpCircle,
  ShieldAlert, Bell, Phone
} from 'lucide-react';
import api from '../api';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Default Marker icon issue in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function OfficerDashboard() {
  const [activeTab, setActiveTab] = useState('cases');
  const [firs, setFirs] = useState([]);
  const [selectedFir, setSelectedFir] = useState(null); // Case folder for managing details
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('sps_user') || '{}');

  // Investigation Update Form State
  const [updateText, setUpdateText] = useState('');
  const [caseStatus, setCaseStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');

  // Complaints state
  const [complaints, setComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  // Schedules state
  const [schedules, setSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [clockingScheduleId, setClockingScheduleId] = useState(null);
  const [shiftNotes, setShiftNotes] = useState('');

  // SOS states
  const [sosAlerts, setSosAlerts] = useState([]);
  const [selectedSos, setSelectedSos] = useState(null);
  const [loadingSos, setLoadingSos] = useState(false);
  const [newSosFlash, setNewSosFlash] = useState(false);
  const [sosCount, setSosCount] = useState(0);
  const sosMapRef = useRef(null);

  // Crime Map states
  const [crimes, setCrimes] = useState([]);
  const [selectedCrimeCategory, setSelectedCrimeCategory] = useState('');
  const [loadingCrimes, setLoadingCrimes] = useState(false);
  const crimeMapRef = useRef(null);

  // Patrol Route states
  const [patrolNodes, setPatrolNodes] = useState([]);
  const [patrolStart, setPatrolStart] = useState('');
  const [patrolEnd, setPatrolEnd] = useState('');
  const [prioritizeHotspots, setPrioritizeHotspots] = useState(true);
  const [optimizedRoute, setOptimizedRoute] = useState(null);
  const [savedPatrolRoutes, setSavedPatrolRoutes] = useState([]);
  const [saveRouteName, setSaveRouteName] = useState('');
  const [loadingPatrol, setLoadingPatrol] = useState(false);
  const patrolMapRef = useRef(null);

  useEffect(() => {
    fetchAssignedFirs();
    fetchAssignedComplaints();
    fetchMySchedules();
    fetchSosAlerts();

    const interval = setInterval(() => {
      fetchSosAlerts(true);
    }, 10000); // poll every 10 seconds for real-time SOS alerts
    return () => clearInterval(interval);
  }, []);

  const fetchAssignedFirs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/firs/assigned');
      setFirs(res.data || []);
    } catch (e) {
      console.error('Failed to load assigned FIRs', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignedComplaints = async () => {
    setLoadingComplaints(true);
    try {
      const res = await api.get('/complaints/assigned');
      setComplaints(res.data || []);
    } catch (e) {
      console.error('Failed to load assigned complaints', e);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const fetchMySchedules = async () => {
    if (!user.officer_details) return;
    setLoadingSchedules(true);
    try {
      const res = await api.get(`/stations/schedules/officer/${user.officer_details.id}`);
      setSchedules(res.data || []);
    } catch (e) {
      console.error('Failed to load schedules', e);
    } finally {
      setLoadingSchedules(false);
    }
  };

  const handleUpdateShiftStatus = async (scheduleId, status, notes = null) => {
    try {
      const payload = { status };
      if (notes !== null) payload.notes = notes;
      
      await api.put(`/stations/schedules/${scheduleId}`, payload);
      setClockingScheduleId(null);
      setShiftNotes('');
      fetchMySchedules();
    } catch (e) {
      console.error('Failed to update shift status', e);
    }
  };

  const handleResolveComplaint = async (cmpId) => {
    try {
      await api.post(`/complaints/${cmpId}/resolve`);
      fetchAssignedComplaints();
    } catch (e) {
      console.error('Failed to resolve complaint', e);
    }
  };

  const fetchPatrolNodes = async () => {
    try {
      const res = await api.get('/patrol/nodes');
      setPatrolNodes(res.data || []);
    } catch (e) {
      console.error('Failed to fetch patrol nodes', e);
    }
  };

  const fetchSavedPatrolRoutes = async () => {
    try {
      const res = await api.get('/patrol/routes');
      setSavedPatrolRoutes(res.data || []);
    } catch (e) {
      console.error('Failed to fetch saved routes', e);
    }
  };

  const handleOptimizePatrolRoute = async (e) => {
    e.preventDefault();
    if (!patrolStart || !patrolEnd) return;
    setLoadingPatrol(true);
    try {
      const res = await api.post('/patrol/optimize', {
        start_node: patrolStart,
        end_node: patrolEnd,
        prioritize_hotspots: prioritizeHotspots
      });
      setOptimizedRoute(res.data);
    } catch (e) {
      console.error('Failed to optimize route', e);
      alert('Failed to calculate optimal patrol path.');
    } finally {
      setLoadingPatrol(false);
    }
  };

  const handleSavePatrolRoute = async () => {
    if (!optimizedRoute || !saveRouteName) return;
    try {
      await api.post('/patrol/routes', {
        name: saveRouteName,
        route_points: optimizedRoute.points,
        risk_score: optimizedRoute.average_risk_score,
        coverage_area: `${patrolStart} to ${patrolEnd}`,
        officer_id: user.officer_details?.id
      });
      setSaveRouteName('');
      alert('Patrol path saved successfully!');
      fetchSavedPatrolRoutes();
    } catch (e) {
      console.error('Failed to save route', e);
      alert('Failed to save patrol path.');
    }
  };

  useEffect(() => {
    if (activeTab === 'patrol') {
      fetchPatrolNodes();
      fetchSavedPatrolRoutes();
    }
  }, [activeTab]);

  // Initialize and update Map when Patrol tab is selected
  useEffect(() => {
    if (activeTab !== 'patrol' || patrolNodes.length === 0) return;

    const timer = setTimeout(() => {
      if (patrolMapRef.current) {
        try {
          patrolMapRef.current.remove();
        } catch (e) {
          console.error(e);
        }
      }

      const map = L.map('patrol-optimization-map').setView([21.1458, 79.0882], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
      patrolMapRef.current = map;

      patrolNodes.forEach(n => {
        L.circleMarker([n.latitude, n.longitude], {
          radius: 8,
          fillColor: '#5BC0BE',
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8
        })
        .addTo(map)
        .bindPopup(`<b>Hub: ${n.name}</b><br/>Area Risk index: ${n.risk_score}`);
      });

      if (optimizedRoute && optimizedRoute.points && optimizedRoute.points.length > 0) {
        const latlngs = optimizedRoute.points.map(p => [p.latitude, p.longitude]);
        const risk = optimizedRoute.average_risk_score;
        const color = risk > 5 ? '#ef4444' : risk > 2.5 ? '#f97316' : '#10b981';

        const polyline = L.polyline(latlngs, {
          color: color,
          weight: 6,
          opacity: 0.8,
          dashArray: '10, 10',
          lineJoin: 'round'
        }).addTo(map);

        map.fitBounds(polyline.getBounds());
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      if (patrolMapRef.current) {
        try {
          patrolMapRef.current.remove();
          patrolMapRef.current = null;
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, [activeTab, patrolNodes, optimizedRoute]);

  const fetchCrimes = async (category = '') => {
    setLoadingCrimes(true);
    try {
      const url = category ? `/analytics/crimes?category=${category}` : '/analytics/crimes';
      const res = await api.get(url);
      setCrimes(res.data || []);
    } catch (e) {
      console.error('Failed to fetch crimes', e);
    } finally {
      setLoadingCrimes(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'crime_map') {
      fetchCrimes(selectedCrimeCategory);
    }
  }, [activeTab, selectedCrimeCategory]);

  // Initialize and update Map when Crime Map tab is selected
  useEffect(() => {
    if (activeTab !== 'crime_map' || crimes.length === 0) return;

    const timer = setTimeout(() => {
      if (crimeMapRef.current) {
        try {
          crimeMapRef.current.remove();
        } catch (e) {
          console.error(e);
        }
      }

      // Center of Nagpur
      const map = L.map('crime-heatmap-map').setView([21.1458, 79.0882], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
      crimeMapRef.current = map;

      // Add hotspots circles for crimes
      crimes.forEach(c => {
        let color = '#ef4444'; // default red
        if (c.category === 'Theft' || c.category === 'Traffic Violations') color = '#f97316'; // orange
        if (c.category === 'Cyber Crime') color = '#eab308'; // yellow
        if (c.category === 'Missing Persons') color = '#3b82f6'; // blue

        L.circle([c.latitude, c.longitude], {
          color: color,
          fillColor: color,
          fillOpacity: 0.35,
          radius: 200,
          weight: 1
        })
        .addTo(map)
        .bindPopup(`
          <div style="color: #fff; font-size: 11px;">
            <b style="color: ${color}; font-weight: bold;">${c.category}</b><br/>
            <b>Location:</b> ${c.location_address}<br/>
            <b>Date:</b> ${new Date(c.date_committed).toLocaleDateString()}<br/>
            <p style="margin-top: 5px; color: #ccc;">${c.description}</p>
          </div>
        `);
      });
    }, 150);

    return () => {
      clearTimeout(timer);
      if (crimeMapRef.current) {
        try {
          crimeMapRef.current.remove();
          crimeMapRef.current = null;
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, [activeTab, crimes]);

  const fetchSosAlerts = async (silent = false) => {
    if (!silent) setLoadingSos(true);
    try {
      const res = await api.get('/sos');
      const alerts = res.data || [];
      setSosAlerts(alerts);
      
      // Check if there are any new active alerts compared to last count
      const activeCount = alerts.filter(a => a.status === 'active').length;
      setSosCount((prev) => {
        if (activeCount > prev) {
          // Play browser beep audio notification
          try {
            const context = new (window.AudioContext || window.webkitAudioContext)();
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(600, context.currentTime);
            gain.gain.setValueAtTime(0.1, context.currentTime);
            osc.connect(gain);
            gain.connect(context.destination);
            osc.start();
            osc.stop(context.currentTime + 0.35);
          } catch (e) {
            console.error('AudioContext fallback', e);
          }
          setNewSosFlash(true);
          setTimeout(() => setNewSosFlash(false), 5000);
        }
        return activeCount;
      });
    } catch (e) {
      console.error('Failed to fetch SOS alerts', e);
    } finally {
      if (!silent) setLoadingSos(false);
    }
  };

  const handleUpdateSosStatus = async (alertId, status) => {
    try {
      await api.put(`/sos/${alertId}`, { status });
      fetchSosAlerts(true);
      if (selectedSos && selectedSos.id === alertId) {
        setSelectedSos(prev => prev ? { ...prev, status } : null);
      }
    } catch (e) {
      console.error('Failed to update SOS status', e);
    }
  };

  // Initialize and update Map when SOS tab is selected
  useEffect(() => {
    if (activeTab !== 'sos' || sosAlerts.length === 0) return;

    const timer = setTimeout(() => {
      if (sosMapRef.current) {
        try {
          sosMapRef.current.remove();
        } catch (e) {
          console.error(e);
        }
      }

      // Center of Nagpur or selected SOS
      const center = selectedSos ? [selectedSos.latitude, selectedSos.longitude] : [21.1458, 79.0882];
      const map = L.map('sos-map').setView(center, selectedSos ? 14 : 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
      sosMapRef.current = map;

      // Add markers for all active/dispatched SOS alerts
      sosAlerts.filter(a => a.status !== 'resolved').forEach(a => {
        const customColor = a.type === 'women_safety' ? '#f43f5e' : '#eab308';
        const markerIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div style="background-color: ${customColor}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px ${customColor}; animation: pulse 1.5s infinite;" class="animate-pulse"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7]
        });

        const marker = L.marker([a.latitude, a.longitude], { icon: markerIcon })
          .addTo(map)
          .bindPopup(`
            <div style="color: #fff; font-size: 11px;">
              <b style="color: ${a.type === 'women_safety' ? '#f43f5e' : '#eab308'}; font-weight: bold;">
                ${a.type === 'women_safety' ? '🚨 WOMEN SAFETY SOS' : '⚠️ GENERAL EMERGENCY'}
              </b><br/>
              <b>Reporter:</b> ${a.citizen_name}<br/>
              <b>Phone:</b> ${a.citizen_phone}<br/>
              <b>Status:</b> ${a.status}<br/>
              <b>Time:</b> ${new Date(a.created_at).toLocaleTimeString()}
            </div>
          `);

        if (selectedSos && selectedSos.id === a.id) {
          marker.openPopup();
        }
      });
    }, 150);

    return () => {
      clearTimeout(timer);
      if (sosMapRef.current) {
        try {
          sosMapRef.current.remove();
          sosMapRef.current = null;
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, [activeTab, sosAlerts, selectedSos]);

  const handleLogout = () => {
    localStorage.removeItem('sps_token');
    localStorage.removeItem('sps_user');
    navigate('/login');
  };

  const handleManageCase = async (firId) => {
    setUpdateError('');
    setUpdateSuccess('');
    setUpdateText('');
    try {
      const res = await api.get(`/firs/${firId}`);
      setSelectedFir(res.data);
      setCaseStatus(res.data.status);
    } catch (e) {
      console.error('Failed to load case folder details', e);
    }
  };

  const submitCaseUpdate = async (e) => {
    e.preventDefault();
    setUpdateError('');
    setUpdateSuccess('');
    setUpdating(true);

    if (!updateText || !caseStatus) {
      setUpdateError('Please fill in update remarks and select a new case status.');
      setUpdating(false);
      return;
    }

    try {
      await api.post(`/firs/${selectedFir.id}/updates`, {
        update_text: updateText,
        status: caseStatus
      });

      setUpdateSuccess('Investigation update posted successfully!');
      setUpdateText('');
      
      // Reload case details
      const res = await api.get(`/firs/${selectedFir.id}`);
      setSelectedFir(res.data);
      
      // Reload main dashboard queue
      fetchAssignedFirs();
    } catch (err) {
      console.error(err);
      setUpdateError(err.response?.data?.error || 'Failed to submit update.');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'under_review':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'investigation_started':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'closed':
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
            <Shield className="h-7 w-7 text-police-gold animate-pulse" />
            <div>
              <h1 className="text-sm font-bold text-white uppercase tracking-wider">Nagpur Police</h1>
              <p className="text-[10px] text-police-gold uppercase tracking-widest font-semibold font-mono">Officer Command</p>
            </div>
          </div>

          <div className="mb-4 text-xs font-semibold text-gray-400 uppercase tracking-widest px-2">Operations</div>
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('cases')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'cases' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <FileText className="h-4 w-4" /> Assigned FIRs
            </button>
            <button
              onClick={() => setActiveTab('complaints')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'complaints' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <FileText className="h-4 w-4" /> Complaints
            </button>
            <button
              onClick={() => setActiveTab('sos')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'sos' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <AlertOctagon className="h-4 w-4" /> Active SOS Signals
            </button>
            <button
              onClick={() => setActiveTab('crime_map')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'crime_map' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <Map className="h-4 w-4" /> Crime Heatmap
            </button>
            <button
              onClick={() => setActiveTab('patrol')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'patrol' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <Map className="h-4 w-4" /> Smart Patrol Routes
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'schedule' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <Calendar className="h-4 w-4" /> Shift Schedule
            </button>
          </nav>
        </div>

        {/* User profile footer */}
        <div className="p-6 border-t border-white/5 flex items-center justify-between">
          <div className="truncate pr-2">
            <p className="text-xs font-bold text-white truncate">{user.full_name || 'Officer'}</p>
            <p className="text-[10px] text-police-gold font-mono truncate">{user.officer_details?.rank || 'Sub-Inspector'}</p>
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
              {activeTab === 'cases' && 'Assigned Case Files (FIR)'}
              {activeTab === 'complaints' && 'Assigned Civic Complaints'}
              {activeTab === 'sos' && 'Emergency SOS Responder Command'}
              {activeTab === 'crime_map' && 'Nagpur Crime Hotspots Heatmap'}
              {activeTab === 'patrol' && 'Patrol Coverage Optimization'}
              {activeTab === 'schedule' && 'Duty Rosters'}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-gray-400 bg-white/5 border border-white/10 px-3 py-1 rounded">
                Duty Division: {user.officer_details?.police_station_name || 'Nagpur HQ'}
              </span>
              <span className="text-xs bg-police-gold/20 px-3 py-1 rounded text-police-gold border border-police-gold/30 font-semibold capitalize font-mono">
                Role: Officer
              </span>
            </div>
          </header>

          {/* Flash SOS Banner */}
          {newSosFlash && (
            <div className="mb-6 bg-red-600/95 text-white rounded-xl p-4 flex items-center gap-3 shadow-2xl border border-red-500 animate-pulse text-xs">
              <ShieldAlert className="h-6 w-6 text-white shrink-0 animate-bounce" />
              <div className="text-left">
                <p className="font-extrabold uppercase tracking-wider">CRITICAL ALARM: NEW ACTIVE EMERGENCY SOS SIGNAL RECEIVED!</p>
                <p className="text-[11px] text-red-200">Go to the "Active SOS Signals" console immediately to deploy response units.</p>
              </div>
              <button onClick={() => setNewSosFlash(false)} className="text-xs hover:underline text-white font-bold ml-auto uppercase tracking-wider">Dismiss</button>
            </div>
          )}

          {activeTab === 'cases' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-400">
                  Review and manage legal incident folders registered under your station's jurisdiction.
                </p>
                <button
                  onClick={fetchAssignedFirs}
                  className="btn-secondary py-1.5 px-3 flex items-center gap-1.5 text-xs font-bold"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh Queue
                </button>
              </div>

              {/* ASSIGNED CASE LIST */}
              <div className="glass-panel rounded-xl overflow-hidden">
                {loading ? (
                  <div className="p-10 text-center font-semibold text-gray-400">Loading cases from station archives...</div>
                ) : firs.length === 0 ? (
                  <div className="p-10 text-center text-gray-500">
                    <FileText className="h-10 w-10 text-gray-600 mx-auto mb-2" />
                    <p className="text-xs">No active cases assigned to this division.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                        <tr>
                          <th className="p-4">FIR Number</th>
                          <th className="p-4">Filer / Victim</th>
                          <th className="p-4">Category</th>
                          <th className="p-4">Date Filed</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {firs.map(f => (
                          <tr key={f.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-4 font-mono font-bold text-white">{f.fir_number}</td>
                            <td className="p-4 font-semibold text-gray-300">{f.citizen_name}</td>
                            <td className="p-4 text-gray-200">{f.category}</td>
                            <td className="p-4 text-gray-400">{new Date(f.created_at).toLocaleDateString()}</td>
                            <td className="p-4">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusColor(f.status)}`}>
                                {f.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleManageCase(f.id)}
                                className="bg-police-steel hover:bg-police-steel/80 text-white font-bold px-3 py-1.5 rounded text-xs flex items-center gap-1.5 ml-auto active:scale-95 transition-all"
                              >
                                <Edit className="h-3 w-3" /> Manage Case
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
          )}

          {activeTab === 'complaints' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-400">
                  Review and resolve civic complaints filed by citizens under your division.
                </p>
                <button
                  onClick={fetchAssignedComplaints}
                  className="btn-secondary py-1.5 px-3 flex items-center gap-1.5 text-xs font-bold"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh Queue
                </button>
              </div>

              {/* ASSIGNED COMPLAINT LIST */}
              <div className="glass-panel rounded-xl overflow-hidden">
                {loadingComplaints ? (
                  <div className="p-10 text-center font-semibold text-gray-400">Loading civic complaints...</div>
                ) : complaints.length === 0 ? (
                  <div className="p-10 text-center text-gray-500">
                    <FileText className="h-10 w-10 text-gray-600 mx-auto mb-2" />
                    <p className="text-xs">No assigned complaints in this division.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                        <tr>
                          <th className="p-4">Ticket ID</th>
                          <th className="p-4">Category</th>
                          <th className="p-4">Description</th>
                          <th className="p-4">Filer</th>
                          <th className="p-4">Date Logged</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {complaints.map(c => (
                          <tr key={c.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-4 font-mono font-bold text-white">{c.complaint_number}</td>
                            <td className="p-4 font-semibold text-gray-300">{c.category}</td>
                            <td className="p-4 text-gray-400 max-w-xs truncate">{c.description}</td>
                            <td className="p-4 text-gray-300">{c.is_anonymous ? 'Anonymous' : c.citizen_name}</td>
                            <td className="p-4 text-gray-400">{new Date(c.created_at).toLocaleDateString()}</td>
                            <td className="p-4">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusColor(c.status)}`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              {c.status !== 'resolved' ? (
                                <button
                                  onClick={() => handleResolveComplaint(c.id)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded text-xs flex items-center gap-1 ml-auto active:scale-95 transition-all shadow"
                                >
                                  <CheckCircle className="h-3.5 w-3.5" /> Resolve
                                </button>
                              ) : (
                                <span className="text-gray-500 text-xs italic pr-4">Resolved</span>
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

          {activeTab === 'sos' && (
            <div className="flex-1 flex flex-col lg:flex-row gap-6 animate-fadeIn">
              {/* SOS Signals List */}
              <div className="w-full lg:w-1/3 flex flex-col gap-4">
                <div className="glass-panel p-4 bg-police-navy/40">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest flex items-center justify-between">
                    <span>SOS Incident Signals Feed</span>
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                  </h3>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 max-h-[500px] pr-2">
                  {sosAlerts.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-500 glass-panel">No active SOS signals. Control room normal.</div>
                  ) : (
                    sosAlerts.map(a => (
                      <div
                        key={a.id}
                        onClick={() => setSelectedSos(a)}
                        className={`glass-panel p-4 rounded-xl cursor-pointer hover:bg-white/5 transition-colors text-xs relative ${
                          selectedSos && selectedSos.id === a.id ? 'border-police-gold bg-police-navy/35' : ''
                        } ${
                          a.status === 'active'
                            ? a.type === 'women_safety'
                              ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)] bg-red-500/5'
                              : 'border-amber-500/40 bg-amber-500/5'
                            : ''
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold ${
                            a.type === 'women_safety' ? 'bg-red-500/20 text-red-400 font-extrabold' : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {a.type === 'women_safety' ? '🚨 Women Safety' : '⚠️ General SOS'}
                          </span>
                          <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold ${
                            a.status === 'active'
                              ? 'bg-red-500/10 text-red-400 animate-pulse'
                              : a.status === 'dispatched'
                              ? 'bg-blue-500/10 text-blue-400'
                              : 'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            {a.status}
                          </span>
                        </div>

                        <div className="space-y-1 text-gray-300">
                          <p className="font-bold text-white text-sm">{a.citizen_name || 'Guest User'}</p>
                          <p className="font-mono text-gray-400">📞 Phone: {a.citizen_phone || 'N/A'}</p>
                          <p className="text-gray-400 font-mono">📍 Lat: {a.latitude.toFixed(4)}, Lng: {a.longitude.toFixed(4)}</p>
                          <p className="text-[10px] text-gray-500">{new Date(a.created_at).toLocaleString()}</p>
                        </div>

                        {a.status !== 'resolved' && (
                          <div className="flex gap-2 mt-3 pt-2 border-t border-white/5">
                            {a.status === 'active' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUpdateSosStatus(a.id, 'dispatched');
                                }}
                                className="w-1/2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 rounded text-[10px] uppercase active:scale-95 transition-all"
                              >
                                Dispatch Patrol
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateSosStatus(a.id, 'resolved');
                              }}
                              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded text-[10px] uppercase active:scale-95 transition-all"
                            >
                              Resolve Alarm
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* SOS Interactive Map */}
              <div className="flex-1 glass-panel rounded-xl overflow-hidden relative min-h-[500px]">
                <div id="sos-map" className="w-full h-full min-h-[500px] z-10" />
              </div>
            </div>
          )}

          {activeTab === 'crime_map' && (
            <div className="flex-1 flex flex-col lg:flex-row gap-6 animate-fadeIn">
              {/* Hotspot Controls / Sidebar */}
              <div className="w-full lg:w-1/3 flex flex-col gap-4">
                <div className="glass-panel p-5 rounded-xl space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                    Heatmap Filters & Insights
                  </h3>
                  
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Filter by Category
                    </label>
                    <select
                      value={selectedCrimeCategory}
                      onChange={(e) => setSelectedCrimeCategory(e.target.value)}
                      className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                    >
                      <option value="">-- All Categories --</option>
                      <option value="Theft">Theft</option>
                      <option value="Robbery">Robbery</option>
                      <option value="Assault">Assault</option>
                      <option value="Cyber Crime">Cyber Crime</option>
                      <option value="Traffic Violations">Traffic Violations</option>
                      <option value="Missing Persons">Missing Persons</option>
                    </select>
                  </div>

                  <div className="bg-white/5 border border-white/5 p-4 rounded-lg text-xs text-gray-400 leading-relaxed">
                    <p className="font-bold text-white mb-1">Color Code Legend:</p>
                    <ul className="space-y-1.5 text-[11px]">
                      <li className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-red-500" />
                        <span>Robbery / Assault (High Priority)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-orange-500" />
                        <span>Theft / Traffic (Medium Priority)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-yellow-500" />
                        <span>Cyber Crime (Technical Audit)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        <span>Missing Persons (Search Operations)</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Heatmap Interactive Map */}
              <div className="flex-1 glass-panel rounded-xl overflow-hidden relative min-h-[500px]">
                <div id="crime-heatmap-map" className="w-full h-full min-h-[500px] z-10" />
              </div>
            </div>
          )}

          {activeTab === 'patrol' && (
            <div className="flex-1 flex flex-col lg:flex-row gap-6 animate-fadeIn">
              {/* Sidebar with form and pre-saved routes */}
              <div className="w-full lg:w-1/3 flex flex-col gap-6">
                
                {/* Form card */}
                <div className="glass-panel p-5 rounded-xl space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                    Optimize Patrol Route
                  </h3>

                  <form onSubmit={handleOptimizePatrolRoute} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Start Hub Node
                      </label>
                      <select
                        value={patrolStart}
                        onChange={(e) => setPatrolStart(e.target.value)}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        required
                      >
                        <option value="">-- Select Start Node --</option>
                        {patrolNodes.map(n => (
                          <option key={n.name} value={n.name}>
                            {n.name} (Risk: {n.risk_score})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Target Hub Node
                      </label>
                      <select
                        value={patrolEnd}
                        onChange={(e) => setPatrolEnd(e.target.value)}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        required
                      >
                        <option value="">-- Select Target Node --</option>
                        {patrolNodes.map(n => (
                          <option key={n.name} value={n.name}>
                            {n.name} (Risk: {n.risk_score})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 py-1">
                      <input
                        type="checkbox"
                        id="prioritizeHotspots"
                        checked={prioritizeHotspots}
                        onChange={(e) => setPrioritizeHotspots(e.target.checked)}
                        className="rounded border-white/10 bg-police-dark text-police-light focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <label htmlFor="prioritizeHotspots" className="text-xs text-gray-300 cursor-pointer font-semibold">
                        Prioritize High Crime Hotspots
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={loadingPatrol}
                      className="w-full btn-gold text-xs uppercase font-extrabold py-2.5 active:scale-95 transition-all"
                    >
                      {loadingPatrol ? 'Running Dijkstra...' : 'Optimize Path'}
                    </button>
                  </form>
                </div>

                {/* Optimisation HUD Stats */}
                {optimizedRoute && (
                  <div className="glass-panel p-5 rounded-xl space-y-4 border-police-light/20">
                    <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                      Optimal Path Metrics
                    </h3>

                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="bg-white/5 p-3 rounded text-center">
                        <span className="text-gray-500 uppercase tracking-widest text-[9px] block mb-1">Path Distance</span>
                        <span className="text-sm font-black text-white font-mono">{optimizedRoute.distance_km} KM</span>
                      </div>
                      <div className="bg-white/5 p-3 rounded text-center">
                        <span className="text-gray-500 uppercase tracking-widest text-[9px] block mb-1">Risk Rating</span>
                        <span className={`text-sm font-black font-mono ${
                          optimizedRoute.average_risk_score > 5
                            ? 'text-red-400'
                            : optimizedRoute.average_risk_score > 2.5
                            ? 'text-orange-400'
                            : 'text-emerald-400'
                        }`}>
                          {optimizedRoute.average_risk_score}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <span className="text-gray-500 uppercase tracking-widest font-bold text-[9px] block">Nodes Sequence</span>
                      <div className="flex flex-wrap gap-1.5 items-center font-semibold text-[11px] text-gray-300">
                        {optimizedRoute.path.map((node, idx) => (
                          <React.Fragment key={node}>
                            {idx > 0 && <span className="text-gray-500 font-bold">➔</span>}
                            <span className="bg-police-steel/20 border border-police-steel/30 px-1.5 py-0.5 rounded text-white font-mono">
                              {node}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-white/5 pt-3 mt-2 space-y-2">
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest">
                        Save Optimized Route
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={saveRouteName}
                          onChange={(e) => setSaveRouteName(e.target.value)}
                          placeholder="e.g. Sector 3 Night Patrol"
                          className="flex-1 bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        />
                        <button
                          onClick={handleSavePatrolRoute}
                          className="bg-police-light hover:bg-police-light/80 text-police-dark font-extrabold px-3 py-1.5 rounded text-[10px] uppercase active:scale-95 transition-all"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Pre-saved Routes Registry */}
                <div className="glass-panel p-5 rounded-xl space-y-3 max-h-[300px] overflow-y-auto">
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                    Saved Duty Patrol Routes
                  </h3>
                  {savedPatrolRoutes.length === 0 ? (
                    <div className="text-center text-[11px] text-gray-500 py-4">No saved routes found.</div>
                  ) : (
                    <div className="space-y-2">
                      {savedPatrolRoutes.map(r => (
                        <div
                          key={r.id}
                          onClick={() => setOptimizedRoute({
                            path: r.route_points.map(p => p.name),
                            points: r.route_points,
                            distance_km: r.risk_score, // fallback mock stats
                            average_risk_score: r.risk_score
                          })}
                          className="p-2.5 bg-white/5 border border-white/5 hover:border-police-light/30 rounded-lg cursor-pointer transition-all flex justify-between items-center text-xs"
                        >
                          <div>
                            <span className="font-bold text-white block">{r.name}</span>
                            <span className="text-[10px] text-gray-400 font-mono">Area: {r.coverage_area}</span>
                          </div>
                          <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${
                            r.risk_score > 5
                              ? 'bg-red-500/10 text-red-400'
                              : r.risk_score > 2.5
                              ? 'bg-orange-500/10 text-orange-400'
                              : 'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            Risk: {r.risk_score}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Map visualization */}
              <div className="flex-1 glass-panel rounded-xl overflow-hidden relative min-h-[500px]">
                <div id="patrol-optimization-map" className="w-full h-full min-h-[500px] z-10" />
              </div>
            </div>
          )}
        </div>

        {/* Clock Out Remarks Modal */}
        {clockingScheduleId && (
          <div className="fixed inset-0 bg-police-dark/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-panel-glow w-full max-w-md rounded-xl p-6 border-police-light/20 relative">
              <h3 className="text-md font-bold text-white border-b border-white/5 pb-2 mb-4">
                Shift Roster: Clock Out
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                    Shift Log Remarks / Notes
                  </label>
                  <textarea
                    rows="4"
                    value={shiftNotes}
                    onChange={(e) => setShiftNotes(e.target.value)}
                    placeholder="Enter details of occurrences, events, or patrol remarks recorded during this shift."
                    className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setClockingScheduleId(null)}
                    className="w-1/2 btn-secondary text-xs uppercase font-bold py-2"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleUpdateShiftStatus(clockingScheduleId, 'completed', shiftNotes)}
                    className="w-1/2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded text-xs uppercase tracking-wider active:scale-95 transition-all shadow"
                  >
                    Clock Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal for Managing Cases (Adding Update + Changing Status) */}
        {selectedFir && (
          <div className="fixed inset-0 bg-police-dark/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-panel-glow w-full max-w-4xl rounded-2xl overflow-hidden border-police-light/20 relative">
              
              <div className="p-6 bg-gradient-to-r from-police-navy to-police-dark border-b border-white/5 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-white text-md">Case Folder Management: {selectedFir.fir_number}</h3>
                  <span className={`text-[9px] uppercase px-2 py-0.5 rounded font-bold ${getStatusColor(selectedFir.status)}`}>
                    {selectedFir.status.replace('_', ' ')}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedFir(null)}
                  className="text-gray-400 hover:text-white font-bold text-sm"
                >
                  ✕ Close
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[75vh] overflow-y-auto">
                
                {/* Left Side: Case Details & Filer Info */}
                <div className="space-y-4">
                  <div className="bg-police-dark/60 p-4 rounded-xl space-y-3 text-xs text-gray-300">
                    <h4 className="text-police-gold font-bold uppercase tracking-wider text-[10px]">Filer Information</h4>
                    <div>
                      <span className="text-gray-500 block">Citizen Filer</span>
                      <span className="font-semibold text-white text-sm">{selectedFir.citizen_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Incident Category</span>
                      <span className="font-semibold text-white text-sm">{selectedFir.category}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Accused / Offense Remarks</span>
                      <p className="text-gray-200 mt-1 leading-relaxed">{selectedFir.description}</p>
                    </div>
                    {selectedFir.evidence_url && (
                      <div className="pt-2">
                        <a
                          href={`http://localhost:5001${selectedFir.evidence_url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-police-steel/30 rounded border border-police-steel/50 text-police-light hover:bg-police-steel/50 font-semibold"
                        >
                          <FileText className="h-4 w-4" /> Download Evidence Attachment
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Timeline section */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-widest flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-police-light" /> Case Timeline Logs
                    </h4>
                    <div className="relative border-l border-police-steel/40 pl-4 ml-2 space-y-4 max-h-[250px] overflow-y-auto">
                      {selectedFir.updates.map(update => (
                        <div key={update.id} className="relative text-[11px]">
                          <span className="absolute left-[-21px] top-1.5 h-2.5 w-2.5 rounded-full bg-police-steel border border-police-dark" />
                          <div>
                            <span className="text-gray-500 font-mono block">{new Date(update.created_at).toLocaleString()}</span>
                            <div className="bg-police-dark/30 border border-white/5 rounded p-2 mt-1">
                              <p className="text-gray-200">{update.update_text}</p>
                              <div className="flex justify-between items-center text-[9px] text-gray-500 mt-1">
                                <span>Status: <span className="text-white capitalize">{update.status_at_update}</span></span>
                                <span>By: <span className="text-police-gold font-semibold">{update.officer_name}</span></span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Side: Case Action Form */}
                <div className="glass-panel p-5 rounded-xl border-white/5 flex flex-col justify-between h-fit">
                  <form onSubmit={submitCaseUpdate} className="space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                      Submit Investigation Progress
                    </h4>

                    {updateError && (
                      <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded p-2.5">
                        {updateError}
                      </div>
                    )}

                    {updateSuccess && (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded p-2.5">
                        {updateSuccess}
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Investigation Status Transition
                      </label>
                      <select
                        required
                        value={caseStatus}
                        onChange={(e) => setCaseStatus(e.target.value)}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                      >
                        <option value="submitted">Submitted (Awaiting Action)</option>
                        <option value="under_review">Under Review</option>
                        <option value="investigation_started">Investigation Started</option>
                        <option value="closed">Closed / Case Resolved</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Case updates & Remarks log
                      </label>
                      <textarea
                        required
                        rows="6"
                        value={updateText}
                        onChange={(e) => setUpdateText(e.target.value)}
                        placeholder="Detail the case updates, statement verification progress, or reasons for status modification."
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={updating}
                      className="btn-gold w-full text-xs uppercase font-bold py-2 flex items-center justify-center gap-1.5 shadow"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {updating ? 'Posting logs...' : 'Save Case Updates'}
                    </button>
                  </form>
                </div>

              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}
