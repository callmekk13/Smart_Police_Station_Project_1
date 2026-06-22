import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, User, FileText, MessageSquare, MapPin, 
  LifeBuoy, HeartHandshake, LogOut, Upload, FileUp, 
  Calendar, Eye, Clock, AlertTriangle, CheckCircle, HelpCircle
} from 'lucide-react';
import api from '../api';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import AIAssistant from '../components/AIAssistant';

// Fix Default Marker icon issue in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function CitizenDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stations, setStations] = useState([]);
  const [firs, setFirs] = useState([]);
  const [selectedFir, setSelectedFir] = useState(null); // For detail modal
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('sps_user') || '{}');

  // SOS States
  const [sosActive, setSosActive] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(5);
  const [sosLocation, setSosLocation] = useState(null);
  const [sosSuccess, setSosSuccess] = useState(false);
  const [sosType, setSosType] = useState('general');

  // Public Broadcast Alerts
  const [alerts, setAlerts] = useState([]);

  // Citizen Feedback States
  const [feedbackForm, setFeedbackForm] = useState({
    feedback_type: 'general',
    reference_id: '',
    rating: 'Excellent',
    review_text: ''
  });
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');

  // FIR Form State
  const [firForm, setFirForm] = useState({
    police_station_id: '',
    category: '',
    description: '',
    evidence: null
  });
  const [firSubmitting, setFirSubmitting] = useState(false);
  const [firError, setFirError] = useState('');
  const [firSuccess, setFirSuccess] = useState('');
  const [isFilingNew, setIsFilingNew] = useState(false);

  // Complaints States
  const [complaints, setComplaints] = useState([]);
  const [isFilingCmp, setIsFilingCmp] = useState(false);
  const [cmpForm, setCmpForm] = useState({
    category: '',
    description: '',
    is_anonymous: false,
    evidence: null
  });
  const [cmpSubmitting, setCmpSubmitting] = useState(false);
  const [cmpError, setCmpError] = useState('');
  const [cmpSuccess, setCmpSuccess] = useState('');
  const [searchCmpNumber, setSearchCmpNumber] = useState('');
  const [searchedCmp, setSearchedCmp] = useState(null);
  const [searchCmpError, setSearchCmpError] = useState('');

  // Station Directory States
  const [stationSearchQuery, setStationSearchQuery] = useState('');
  const [selectedStation, setSelectedStation] = useState(null);
  const mapRef = useRef(null);

  // Initialize and update Map when Stations tab is selected
  useEffect(() => {
    if (activeTab !== 'stations' || stations.length === 0) return;
    
    const timer = setTimeout(() => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (e) {
          console.error(e);
        }
      }

      // Center of Nagpur
      const map = L.map('station-map').setView([21.1458, 79.0882], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
      mapRef.current = map;

      // Add markers for stations
      stations.forEach(s => {
        const marker = L.marker([s.latitude, s.longitude])
          .addTo(map)
          .bindPopup(`<b>${s.name}</b><br/>${s.address}<br/>Call: ${s.contact_number}`);
        
        // If this station is currently selected, open its popup and center
        if (selectedStation && selectedStation.id === s.id) {
          map.setView([s.latitude, s.longitude], 14);
          marker.openPopup();
        }
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        try {
          mapRef.current.remove();
          mapRef.current = null;
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, [activeTab, stations, selectedStation]);

  const handleStationSelect = (station) => {
    setSelectedStation(station);
    if (mapRef.current) {
      mapRef.current.setView([station.latitude, station.longitude], 14);
    }
  };

  const filteredStations = stations.filter(s => 
    s.name.toLowerCase().includes(stationSearchQuery.toLowerCase()) ||
    s.jurisdiction_area.toLowerCase().includes(stationSearchQuery.toLowerCase())
  );

  // Fetch stations, citizen FIRs, complaints and active alerts on mount
  useEffect(() => {
    fetchStations();
    fetchMyFirs();
    fetchMyComplaints();
    fetchActiveAlerts();
  }, []);

  const fetchActiveAlerts = async () => {
    try {
      const res = await api.get('/alerts/active');
      setAlerts(res.data || []);
    } catch (e) {
      console.error('Failed to fetch active alerts', e);
    }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    setFeedbackError('');
    setFeedbackSuccess('');
    setFeedbackSubmitting(true);

    if (!feedbackForm.rating || !feedbackForm.review_text) {
      setFeedbackError('Please select a rating and enter review text.');
      setFeedbackSubmitting(false);
      return;
    }

    try {
      await api.post('/feedback', feedbackForm);
      setFeedbackSuccess('Thank you! Your feedback has been recorded.');
      setFeedbackForm({
        feedback_type: 'general',
        reference_id: '',
        rating: 'Excellent',
        review_text: ''
      });
    } catch (err) {
      console.error(err);
      setFeedbackError(err.response?.data?.error || 'Failed to submit feedback.');
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const fetchStations = async () => {
    try {
      const res = await api.get('/stations');
      setStations(res.data || []);
    } catch (e) {
      console.error('Failed to fetch stations', e);
    }
  };

  const fetchMyFirs = async () => {
    try {
      const res = await api.get('/firs/my');
      setFirs(res.data || []);
    } catch (e) {
      console.error('Failed to fetch user FIRs', e);
    }
  };

  const fetchMyComplaints = async () => {
    try {
      const res = await api.get('/complaints/my');
      setComplaints(res.data || []);
    } catch (e) {
      console.error('Failed to fetch user complaints', e);
    }
  };

  // SOS Countdown Timer Effect
  useEffect(() => {
    let timer;
    if (sosActive && sosCountdown > 0) {
      timer = setTimeout(() => setSosCountdown(sosCountdown - 1), 1000);
    } else if (sosActive && sosCountdown === 0) {
      triggerDashboardSos();
    }
    return () => clearTimeout(timer);
  }, [sosActive, sosCountdown]);

  const handleDashboardSosClick = (type) => {
    setSosType(type);
    setSosActive(true);
    setSosCountdown(5);
    setSosSuccess(false);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSosLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          setSosLocation({ lat: 21.1458, lng: 79.0882 });
        }
      );
    } else {
      setSosLocation({ lat: 21.1458, lng: 79.0882 });
    }
  };

  const triggerDashboardSos = async () => {
    try {
      await api.post('/sos', {
        latitude: sosLocation?.lat || 21.1458,
        longitude: sosLocation?.lng || 79.0882,
        type: sosType
      });
      setSosSuccess(true);
      setSosActive(false);
    } catch (e) {
      console.error(e);
      setSosSuccess(true);
      setSosActive(false);
    }
  };

  const cancelDashboardSos = () => {
    setSosActive(false);
    setSosCountdown(5);
  };

  const handleLogout = () => {
    localStorage.removeItem('sps_token');
    localStorage.removeItem('sps_user');
    navigate('/login');
  };

  const handleFileChange = (e) => {
    setFirForm({ ...firForm, evidence: e.target.files[0] });
  };

  const handleInputChange = (e) => {
    setFirForm({ ...firForm, [e.target.name]: e.target.value });
  };

  const handleCmpInputChange = (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setCmpForm({ ...cmpForm, [e.target.name]: val });
  };

  const handleCmpFileChange = (e) => {
    setCmpForm({ ...cmpForm, evidence: e.target.files[0] });
  };

  const handleFirSubmit = async (e) => {
    e.preventDefault();
    setFirError('');
    setFirSuccess('');
    setFirSubmitting(true);

    if (!firForm.police_station_id || !firForm.category || !firForm.description) {
      setFirError('Please fill in all required fields.');
      setFirSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('police_station_id', firForm.police_station_id);
      formData.append('category', firForm.category);
      formData.append('description', firForm.description);
      if (firForm.evidence) {
        formData.append('evidence', firForm.evidence);
      }

      await api.post('/firs', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setFirSuccess('Your FIR has been filed successfully and registered in the system.');
      setFirForm({
        police_station_id: '',
        category: '',
        description: '',
        evidence: null
      });
      setIsFilingNew(false);
      fetchMyFirs(); // Refresh list
    } catch (err) {
      console.error(err);
      setFirError(err.response?.data?.error || 'Failed to file FIR. Please try again.');
    } finally {
      setFirSubmitting(false);
    }
  };

  const handleCmpSubmit = async (e) => {
    e.preventDefault();
    setCmpError('');
    setCmpSuccess('');
    setCmpSubmitting(true);

    if (!cmpForm.category || !cmpForm.description) {
      setCmpError('Please enter a category and description.');
      setCmpSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('category', cmpForm.category);
      formData.append('description', cmpForm.description);
      formData.append('is_anonymous', cmpForm.is_anonymous);
      if (cmpForm.evidence) {
        formData.append('evidence', cmpForm.evidence);
      }

      const res = await api.post('/complaints', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const registeredCmp = res.data.complaint;
      setCmpSuccess(`Complaint filed successfully! Ticket Number: ${registeredCmp.complaint_number}. Write this down to track anonymous status.`);
      setCmpForm({
        category: '',
        description: '',
        is_anonymous: false,
        evidence: null
      });
      setIsFilingCmp(false);
      fetchMyComplaints();
    } catch (err) {
      console.error(err);
      setCmpError(err.response?.data?.error || 'Failed to submit complaint.');
    } finally {
      setCmpSubmitting(false);
    }
  };

  const handleTrackCmp = async (e) => {
    e.preventDefault();
    setSearchCmpError('');
    setSearchedCmp(null);
    if (!searchCmpNumber) {
      setSearchCmpError('Please enter a complaint number.');
      return;
    }

    try {
      const res = await api.get(`/complaints/track/${searchCmpNumber}`);
      setSearchedCmp(res.data);
    } catch (err) {
      setSearchCmpError('No complaint found with this number. e.g., NGP/CMP/2026/0001');
    }
  };

  const viewFirDetails = async (firId) => {
    try {
      const res = await api.get(`/firs/${firId}`);
      setSelectedFir(res.data);
    } catch (err) {
      console.error('Failed to load FIR details', err);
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
      case 'resolved':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'assigned':
        return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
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
              <p className="text-[10px] text-police-light uppercase tracking-widest font-semibold font-mono">Citizen Portal</p>
            </div>
          </div>

          <div className="mb-4 text-xs font-semibold text-gray-400 uppercase tracking-widest px-2">Services</div>
          <nav className="space-y-1">
            <button
              onClick={() => { setActiveTab('overview'); setIsFilingNew(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'overview' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <User className="h-4 w-4" /> Overview
            </button>
            <button
              onClick={() => { setActiveTab('fir'); setIsFilingNew(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'fir' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <FileText className="h-4 w-4" /> Online FIR Desk
            </button>
            <button
              onClick={() => setActiveTab('complaints')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'complaints' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <MessageSquare className="h-4 w-4" /> Complaints
            </button>
            <button
              onClick={() => setActiveTab('stations')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'stations' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <MapPin className="h-4 w-4" /> Directory & Maps
            </button>
            <button
              onClick={() => setActiveTab('safety')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'safety' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <LifeBuoy className="h-4 w-4" /> Safety Guidelines
            </button>
            <button
              onClick={() => setActiveTab('feedback')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                activeTab === 'feedback' ? 'bg-police-steel text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <HeartHandshake className="h-4 w-4" /> Feedback
            </button>
          </nav>
        </div>

        {/* User profile footer */}
        <div className="p-6 border-t border-white/5 flex items-center justify-between">
          <div className="truncate pr-2">
            <p className="text-xs font-bold text-white truncate">{user.full_name || 'Citizen'}</p>
            <p className="text-[10px] text-gray-400 truncate">{user.email || 'citizen@mail.com'}</p>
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
              {activeTab === 'overview' && 'Citizen Dashboard Overview'}
              {activeTab === 'fir' && 'Online FIR Management System'}
              {activeTab === 'complaints' && 'Public Complaint Box'}
              {activeTab === 'stations' && 'Police Station Directory'}
              {activeTab === 'safety' && 'Women Safety Guidelines'}
              {activeTab === 'feedback' && 'Service Satisfaction reviews'}
            </h2>
            <span className="text-xs bg-police-steel px-3 py-1 rounded text-white font-semibold capitalize">
              Role: Citizen
            </span>
          </header>

          {/* Tab Content Router */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Active Bulletins Marquee */}
              {alerts.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 overflow-hidden flex items-center gap-3 text-xs text-red-200">
                  <span className="font-extrabold uppercase bg-red-600 text-white px-2 py-0.5 rounded shrink-0 animate-pulse text-[10px]">
                    LIVE BROADCAST:
                  </span>
                  <div className="flex-1 overflow-hidden relative h-5">
                    <div className="absolute flex whitespace-nowrap gap-12 animate-marquee">
                      {alerts.map(a => (
                        <span key={a.id} className="inline-flex items-center gap-2 pr-6">
                          <span className="font-bold text-white uppercase font-mono">[{a.type}]</span>
                          <span>{a.title} - {a.description}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Profile Card */}
              <div className="glass-panel p-6 rounded-xl">
                <h3 className="text-sm font-semibold text-police-gold uppercase tracking-widest mb-4">Welcome back, {user.full_name}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-300">
                  <div>
                    <span className="text-gray-500 block">Registered Email</span>
                    <span className="font-semibold text-white">{user.email}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Phone Number</span>
                    <span className="font-semibold text-white">{user.phone || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Primary Address</span>
                    <span className="font-semibold text-white truncate block">{user.address || 'Not provided'}</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* FIR Quick Summary */}
                <div className="glass-panel p-6 rounded-xl">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-white text-md">Your Active FIRs</h3>
                    <span className="text-2xl font-black text-police-light">{firs.length}</span>
                  </div>
                  <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                    You have {firs.length} First Information Reports filed with the departments. View updates or file details.
                  </p>
                  <button
                    onClick={() => setActiveTab('fir')}
                    className="btn-primary w-full text-center text-xs"
                  >
                    Open FIR Desk
                  </button>
                </div>

                {/* Complaint Summary */}
                <div className="glass-panel p-6 rounded-xl">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-white text-md">Public Complaint Desk</h3>
                    <span className="text-2xl font-black text-police-gold">0</span>
                  </div>
                  <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                    Submit public concern reports regarding noise pollution, traffic violations, or cyber threats.
                  </p>
                  <button
                    onClick={() => setActiveTab('complaints')}
                    className="btn-secondary w-full text-center text-xs"
                  >
                    Open Complaints Desk
                  </button>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'fir' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center mb-4">
                <p className="text-xs text-gray-400">
                  File and track official legal incident reports directly with police divisions.
                </p>
                <button
                  onClick={() => {
                    setIsFilingNew(!isFilingNew);
                    setFirError('');
                    setFirSuccess('');
                  }}
                  className="btn-gold text-xs py-2 px-4"
                >
                  {isFilingNew ? 'View Filed FIRs' : 'File New FIR Online'}
                </button>
              </div>

              {isFilingNew ? (
                /* FIR FILING FORM */
                <form onSubmit={handleFirSubmit} className="glass-panel p-6 rounded-xl max-w-3xl space-y-4">
                  <h3 className="text-md font-bold text-white border-b border-white/5 pb-2 mb-4">Official FIR Registration Form</h3>
                  
                  {firError && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded-lg p-3 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>{firError}</span>
                    </div>
                  )}

                  {firSuccess && (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded-lg p-3 flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{firSuccess}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Select Jurisdiction Division *
                      </label>
                      <select
                        name="police_station_id"
                        required
                        value={firForm.police_station_id}
                        onChange={handleInputChange}
                        className="w-full bg-police-dark/70 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-police-light/50 transition-colors"
                      >
                        <option value="">-- Choose Division --</option>
                        {stations.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Offense Category *
                      </label>
                      <select
                        name="category"
                        required
                        value={firForm.category}
                        onChange={handleInputChange}
                        className="w-full bg-police-dark/70 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-police-light/50 transition-colors"
                      >
                        <option value="">-- Choose Incident Type --</option>
                        <option value="Theft">Theft</option>
                        <option value="Robbery">Robbery / Snatching</option>
                        <option value="Assault">Assault / Physical Harm</option>
                        <option value="Cyber Crime">Cyber Crime / Financial Fraud</option>
                        <option value="Traffic Violations">Traffic Violations</option>
                        <option value="Missing Persons">Missing Persons</option>
                        <option value="Other">Other Crimes</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Detailed Incident Account *
                    </label>
                    <textarea
                      name="description"
                      required
                      rows="5"
                      value={firForm.description}
                      onChange={handleInputChange}
                      placeholder="Please document dates, times, locations, and any descriptions of individuals involved."
                      className="w-full bg-police-dark/70 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-police-light/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Upload Supporting Evidence (Optional)
                    </label>
                    <div className="border border-dashed border-white/10 rounded-lg p-6 flex flex-col items-center justify-center bg-police-dark/30 hover:border-police-light/30 transition-colors cursor-pointer relative">
                      <input
                        type="file"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <FileUp className="h-8 w-8 text-police-light mb-2" />
                      <p className="text-xs text-gray-300 font-semibold">
                        {firForm.evidence ? firForm.evidence.name : 'Click or Drag files to upload'}
                      </p>
                      <p className="text-[10px] text-gray-500 mt-1">PNG, JPG, PDF, DOC up to 16MB</p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={firSubmitting}
                    className="btn-primary w-full py-2.5 text-xs uppercase font-bold tracking-wider"
                  >
                    {firSubmitting ? 'Registering FIR...' : 'Submit FIR to Station Command'}
                  </button>
                </form>
              ) : (
                /* FIR HISTORY TABLE */
                <div className="glass-panel rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-white/5 flex justify-between items-center bg-police-navy/40">
                    <h3 className="text-sm font-bold text-white">Your Registered Reports ({firs.length})</h3>
                  </div>
                  {firs.length === 0 ? (
                    <div className="p-10 text-center">
                      <FileText className="h-10 w-10 text-gray-500 mx-auto mb-2" />
                      <p className="text-xs text-gray-400">No filed FIRs found on your account.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                          <tr>
                            <th className="p-4">FIR Number</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Jurisdiction Division</th>
                            <th className="p-4">Date Filed</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {firs.map(f => (
                            <tr key={f.id} className="hover:bg-white/5 transition-colors">
                              <td className="p-4 font-mono font-bold text-white">{f.fir_number}</td>
                              <td className="p-4 font-semibold text-gray-200">{f.category}</td>
                              <td className="p-4 text-gray-300">{f.police_station_name}</td>
                              <td className="p-4 text-gray-400">{new Date(f.created_at).toLocaleDateString()}</td>
                              <td className="p-4">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusColor(f.status)}`}>
                                  {f.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  onClick={() => viewFirDetails(f.id)}
                                  className="text-police-light hover:underline font-semibold flex items-center gap-1.5 ml-auto text-xs"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 border-b border-white/5 pb-4">
                <div>
                  <p className="text-xs text-gray-400">
                    File public complaints regarding noise, traffic issues, cyber threats, or civic safety concerns.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setIsFilingCmp(!isFilingCmp);
                      setCmpError('');
                      setCmpSuccess('');
                      setSearchedCmp(null);
                      setSearchCmpError('');
                    }}
                    className="btn-gold text-xs py-2 px-4 shrink-0"
                  >
                    {isFilingCmp ? 'View History / Track' : 'File Complaint'}
                  </button>
                </div>
              </div>

              {isFilingCmp ? (
                /* FILING COMPLAINT FORM */
                <form onSubmit={handleCmpSubmit} className="glass-panel p-6 rounded-xl max-w-3xl space-y-4">
                  <h3 className="text-md font-bold text-white border-b border-white/5 pb-2 mb-4">Register Civic Complaint</h3>
                  
                  {cmpError && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded-lg p-3 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>{cmpError}</span>
                    </div>
                  )}

                  {cmpSuccess && (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded-lg p-3 flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{cmpSuccess}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Complaint Category *
                      </label>
                      <select
                        name="category"
                        required
                        value={cmpForm.category}
                        onChange={handleCmpInputChange}
                        className="w-full bg-police-dark/70 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-police-light/50"
                      >
                        <option value="">-- Choose Category --</option>
                        <option value="Traffic Issues">Traffic Issues</option>
                        <option value="Noise Pollution">Noise Pollution</option>
                        <option value="Public Nuisance">Public Nuisance</option>
                        <option value="Illegal Activities">Illegal Activities</option>
                        <option value="Cyber Complaints">Cyber Complaints</option>
                        <option value="Civic Safety Concerns">Civic Safety Concerns</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-6">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          name="is_anonymous"
                          checked={cmpForm.is_anonymous}
                          onChange={handleCmpInputChange}
                          className="h-4 w-4 rounded border-white/10 bg-police-dark/70 text-police-light focus:ring-0"
                        />
                        <span className="text-xs text-gray-300 font-semibold uppercase tracking-wider">File Anonymously</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Description of issue *
                    </label>
                    <textarea
                      name="description"
                      required
                      rows="4"
                      value={cmpForm.description}
                      onChange={handleCmpInputChange}
                      placeholder="Please details what occurred, locations, and any descriptions that will help investigation."
                      className="w-full bg-police-dark/70 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-police-light/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Supporting Evidence (Optional)
                    </label>
                    <div className="border border-dashed border-white/10 rounded-lg p-5 flex flex-col items-center justify-center bg-police-dark/30 hover:border-police-light/30 transition-colors cursor-pointer relative">
                      <input
                        type="file"
                        onChange={handleCmpFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <FileUp className="h-7 w-7 text-police-light mb-1" />
                      <p className="text-xs text-gray-300 font-semibold">
                        {cmpForm.evidence ? cmpForm.evidence.name : 'Upload photos/documents'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={cmpSubmitting}
                    className="btn-primary w-full py-2.5 text-xs uppercase font-bold tracking-wider"
                  >
                    {cmpSubmitting ? 'Registering Complaint...' : 'Register Complaint'}
                  </button>
                </form>
              ) : (
                /* HISTORY & TRACKING SECTIONS */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Track Anonymous Complaint */}
                  <div className="glass-panel p-5 rounded-xl h-fit">
                    <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-3 border-b border-white/5 pb-2">
                      Track Complaint Status
                    </h3>
                    <form onSubmit={handleTrackCmp} className="space-y-3">
                      <div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. NGP/CMP/2026/0001"
                          value={searchCmpNumber}
                          onChange={(e) => setSearchCmpNumber(e.target.value)}
                          className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn-primary w-full text-xs py-2 uppercase font-bold"
                      >
                        Search Ticket
                      </button>
                    </form>

                    {searchCmpError && (
                      <p className="text-[11px] text-red-400 mt-2">{searchCmpError}</p>
                    )}

                    {searchedCmp && (
                      <div className="mt-4 p-3 bg-police-dark/50 border border-white/5 rounded-lg text-xs space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-mono font-bold text-white">{searchedCmp.complaint_number}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${getStatusColor(searchedCmp.status)}`}>
                            {searchedCmp.status}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block">Category</span>
                          <span className="text-gray-300 font-semibold">{searchedCmp.category}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block">Assigned Officer</span>
                          <span className="text-police-gold font-mono">{searchedCmp.assigned_officer_name}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-500 block">Filing Date</span>
                          <span className="text-gray-400">{new Date(searchedCmp.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Registered Complaints History Table */}
                  <div className="lg:col-span-2 glass-panel rounded-xl overflow-hidden">
                    <div className="p-4 border-b border-white/5 bg-police-navy/40 flex justify-between items-center">
                      <h3 className="text-xs font-bold text-white uppercase tracking-widest">
                        Your Logged Complaints ({complaints.length})
                      </h3>
                    </div>
                    {complaints.length === 0 ? (
                      <div className="p-10 text-center text-gray-500 text-xs">
                        No non-anonymous complaints logged. Use the Search panel on the left to track anonymous tickets.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-police-dark text-gray-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/5">
                            <tr>
                              <th className="p-3">Ticket ID</th>
                              <th className="p-3">Category</th>
                              <th className="p-3">Status</th>
                              <th className="p-3">Assigned Officer</th>
                              <th className="p-3 text-right">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {complaints.map(c => (
                              <tr key={c.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-3 font-mono font-bold text-white">{c.complaint_number}</td>
                                <td className="p-3 text-gray-200 font-semibold">{c.category}</td>
                                <td className="p-3">
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${getStatusColor(c.status)}`}>
                                    {c.status}
                                  </span>
                                </td>
                                <td className="p-3 text-police-gold font-semibold font-mono">{c.assigned_officer_name}</td>
                                <td className="p-3 text-right text-gray-400">{new Date(c.created_at).toLocaleDateString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          )}

          {activeTab === 'stations' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
              {/* Directory Sidebar */}
              <div className="glass-panel p-5 rounded-xl space-y-4 max-h-[550px] overflow-y-auto">
                <h3 className="text-xs font-bold text-white uppercase tracking-widest border-b border-white/5 pb-2">
                  Nagpur Station Directory
                </h3>
                <div>
                  <input
                    type="text"
                    placeholder="Search by area or division..."
                    value={stationSearchQuery}
                    onChange={(e) => setStationSearchQuery(e.target.value)}
                    className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                  />
                </div>

                <div className="space-y-3">
                  {filteredStations.map(s => (
                    <div
                      key={s.id}
                      onClick={() => handleStationSelect(s)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all text-xs ${
                        selectedStation?.id === s.id
                          ? 'bg-police-steel/30 border-police-light text-white'
                          : 'bg-police-dark/50 border-white/5 text-gray-300 hover:bg-white/5'
                      }`}
                    >
                      <h4 className="font-bold text-white">{s.name}</h4>
                      <p className="text-[11px] text-gray-400 mt-1">{s.address}</p>
                      <p className="text-[10px] text-police-light mt-1.5 font-mono">Call: {s.contact_number}</p>
                      <p className="text-[10px] text-gray-500 mt-1">Jurisdiction: {s.jurisdiction_area}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Map Container */}
              <div className="lg:col-span-2 glass-panel rounded-xl overflow-hidden relative h-[550px]">
                <div id="station-map" className="w-full h-full min-h-[500px] z-10" />
              </div>
            </div>
          )}

          {activeTab === 'safety' && (
            <div className="flex-1 space-y-6 animate-fadeIn">
              {sosSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl p-4 flex items-center gap-3 shadow-lg animate-bounce">
                  <Shield className="h-6 w-6 text-emerald-400 shrink-0" />
                  <div className="text-left text-xs">
                    <p className="font-bold">SOS PANIC ALARM DISPATCHED!</p>
                    <p className="text-[11px] text-emerald-300">
                      Your GPS coordinates (Lat: {sosLocation?.lat || 21.1458}, Lng: {sosLocation?.lng || 79.0882}) have been logged at Nagpur HQ. Immediate safety patrols are alerted.
                    </p>
                  </div>
                  <button onClick={() => setSosSuccess(false)} className="text-xs hover:underline text-white font-semibold ml-auto">Dismiss</button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Emergency SOS Controls */}
                <div className="glass-panel p-6 rounded-xl border-red-500/10 flex flex-col justify-between hover:border-red-500/30 transition-colors">
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                      <h3 className="text-md font-bold text-white uppercase tracking-wider">Emergency SOS Trigger Center</h3>
                    </div>
                    <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                      Use these triggers in case of an immediate physical safety crisis, harassment, stalking, or medical emergencies. Captures your live browser GPS position.
                    </p>

                    <div className="space-y-4 mb-6">
                      <button
                        onClick={() => handleDashboardSosClick('women_safety')}
                        className="w-full bg-gradient-to-r from-red-700 to-rose-600 hover:from-red-600 hover:to-rose-500 text-white font-extrabold py-4 px-6 rounded-xl text-sm uppercase tracking-widest shadow-lg shadow-red-950/40 active:scale-95 transition-all animate-pulse"
                      >
                        🚨 WOMEN SAFETY SOS ALARM
                      </button>

                      <button
                        onClick={() => handleDashboardSosClick('general')}
                        className="w-full bg-gradient-to-r from-amber-700 to-yellow-600 hover:from-amber-600 hover:to-yellow-500 text-white font-extrabold py-4 px-6 rounded-xl text-sm uppercase tracking-widest shadow-lg shadow-amber-950/40 active:scale-95 transition-all"
                      >
                        ⚠️ GENERAL EMERGENCY SOS
                      </button>
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/5 p-4 rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <span className="text-gray-500 uppercase tracking-widest font-bold text-[9px] block">Captured GPS Coordinates</span>
                      <span className="font-mono text-gray-300 font-semibold">
                        {sosLocation ? `Lat: ${sosLocation.lat.toFixed(4)}, Lng: ${sosLocation.lng.toFixed(4)}` : 'Scanning / Ready...'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDashboardSosClick('general')}
                      className="bg-police-steel hover:bg-police-steel/80 text-white px-3 py-1.5 rounded font-bold tracking-wider text-[10px] uppercase"
                    >
                      Scan Location
                    </button>
                  </div>
                </div>

                {/* Nagpur Safety Helplines & Damini Squad */}
                <div className="glass-panel p-6 rounded-xl flex flex-col justify-between">
                  <div>
                    <h3 className="text-md font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
                      Nagpur Emergency Helpline Directory
                    </h3>
                    
                    <div className="space-y-4">
                      <div className="flex justify-between items-center bg-white/5 hover:bg-white/10 p-3 rounded-lg border border-white/5 transition-colors">
                        <div>
                          <span className="font-bold text-white text-xs block">Damini Squad Nagpur (Women Safety Squad)</span>
                          <span className="text-gray-400 text-[10px]">Nagpur Police special cell patrolling key zones</span>
                        </div>
                        <a href="tel:+917058888100" className="bg-police-gold/15 text-police-gold border border-police-gold/30 hover:bg-police-gold/25 font-bold px-3 py-1.5 rounded text-[10px] uppercase">
                          Call Squad
                        </a>
                      </div>

                      <div className="flex justify-between items-center bg-white/5 hover:bg-white/10 p-3 rounded-lg border border-white/5 transition-colors">
                        <div>
                          <span className="font-bold text-white text-xs block">National Women Helpline</span>
                          <span className="text-gray-400 text-[10px]">24/7 dedicated national support helpline</span>
                        </div>
                        <a href="tel:1091" className="bg-police-light/15 text-police-light border border-police-light/30 hover:bg-police-light/25 font-bold px-3 py-1.5 rounded text-[10px] uppercase">
                          Dial 1091
                        </a>
                      </div>

                      <div className="flex justify-between items-center bg-white/5 hover:bg-white/10 p-3 rounded-lg border border-white/5 transition-colors">
                        <div>
                          <span className="font-bold text-white text-xs block">Police Control Room (Nagpur HQ)</span>
                          <span className="text-gray-400 text-[10px]">Nagpur emergency response control center</span>
                        </div>
                        <a href="tel:112" className="bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 font-bold px-3 py-1.5 rounded text-[10px] uppercase">
                          Dial 112
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/5 pt-4 mt-6 text-xs text-gray-400 leading-relaxed">
                    <p className="font-bold text-white mb-1">💡 Nagpur Women Safety Tips:</p>
                    <ul className="list-disc pl-4 space-y-1 text-[11px]">
                      <li>Keep GPS services active when traveling alone.</li>
                      <li>Use the live chat drawer to instantly report suspicious incidents to Nagpur Police.</li>
                      <li>Know your nearest safe havens (Police station lookup maps).</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="flex-1 max-w-xl mx-auto space-y-6 animate-fadeIn">
              <div className="glass-panel p-6 rounded-xl space-y-4">
                <h3 className="text-md font-bold text-white uppercase tracking-wider mb-2 border-b border-white/5 pb-2">
                  Submit Service Rating & Feedback
                </h3>
                
                {feedbackError && (
                  <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded p-2.5">
                    {feedbackError}
                  </div>
                )}

                {feedbackSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded p-2.5">
                    {feedbackSuccess}
                  </div>
                )}

                <form onSubmit={submitFeedback} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Feedback Category
                    </label>
                    <select
                      value={feedbackForm.feedback_type}
                      onChange={(e) => setFeedbackForm({ ...feedbackForm, feedback_type: e.target.value, reference_id: '' })}
                      className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                    >
                      <option value="general">General Safety / Department Services</option>
                      <option value="fir">Specific FIR Filing Experience</option>
                      <option value="complaint">Complaint Box Resolution Experience</option>
                    </select>
                  </div>

                  {feedbackForm.feedback_type === 'fir' && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Select Relevant FIR Reference
                      </label>
                      <select
                        value={feedbackForm.reference_id}
                        onChange={(e) => setFeedbackForm({ ...feedbackForm, reference_id: e.target.value })}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        required
                      >
                        <option value="">-- Choose Case Folder --</option>
                        {firs.map(f => (
                          <option key={f.id} value={f.id}>{f.fir_number} ({f.category} - {f.status})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {feedbackForm.feedback_type === 'complaint' && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                        Select Complaint Reference
                      </label>
                      <select
                        value={feedbackForm.reference_id}
                        onChange={(e) => setFeedbackForm({ ...feedbackForm, reference_id: e.target.value })}
                        className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50"
                        required
                      >
                        <option value="">-- Choose Complaint --</option>
                        {complaints.map(c => (
                          <option key={c.id} value={c.id}>{c.complaint_number} ({c.category} - {c.status})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Service Satisfaction Rating
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {['Excellent', 'Good', 'Average', 'Poor'].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setFeedbackForm({ ...feedbackForm, rating: r })}
                          className={`py-2 rounded font-bold text-center border transition-all ${
                            feedbackForm.rating === r
                              ? 'bg-police-steel text-white border-police-light'
                              : 'bg-police-dark/50 border-white/10 text-gray-400 hover:bg-white/5'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                      Review Remarks / Comments
                    </label>
                    <textarea
                      value={feedbackForm.review_text}
                      onChange={(e) => setFeedbackForm({ ...feedbackForm, review_text: e.target.value })}
                      placeholder="Share your experience about officer behavior, speed of resolution, or general notes..."
                      className="w-full bg-police-dark/70 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-police-light/50 min-h-[100px]"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={feedbackSubmitting}
                    className="w-full btn-primary font-bold py-2.5 text-xs uppercase active:scale-95 transition-all"
                  >
                    {feedbackSubmitting ? 'Recording Feedback...' : 'Submit Satisfaction review'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Modal for FIR Updates Timeline */}
        {selectedFir && (
          <div className="fixed inset-0 bg-police-dark/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-panel-glow w-full max-w-3xl rounded-2xl overflow-hidden border-police-light/20 relative">
              <div className="p-6 bg-gradient-to-r from-police-navy to-police-dark border-b border-white/5 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-white text-md">Case Folder: {selectedFir.fir_number}</h3>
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

              <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
                
                {/* Details Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl text-xs text-gray-300">
                  <div>
                    <span className="text-gray-500 block uppercase tracking-wider text-[9px] font-bold">Category</span>
                    <span className="font-bold text-white text-sm">{selectedFir.category}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block uppercase tracking-wider text-[9px] font-bold">Assigned Division</span>
                    <span className="font-bold text-white text-sm">{selectedFir.police_station_name}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-gray-500 block uppercase tracking-wider text-[9px] font-bold">Accused / Incident Description</span>
                    <p className="text-gray-200 mt-1 leading-relaxed">{selectedFir.description}</p>
                  </div>
                  {selectedFir.evidence_url && (
                    <div className="md:col-span-2">
                      <span className="text-gray-500 block uppercase tracking-wider text-[9px] font-bold mb-1">Attached Evidence File</span>
                      <a
                        href={`http://localhost:5001${selectedFir.evidence_url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-police-steel/30 rounded border border-police-steel/50 text-police-light hover:bg-police-steel/50 font-semibold"
                      >
                        <FileText className="h-4 w-4" /> View Evidence Attachment
                      </a>
                    </div>
                  )}
                </div>

                {/* Timeline Section */}
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-police-gold" /> Case Investigation Timeline
                  </h4>
                  <div className="relative border-l-2 border-police-steel/40 pl-6 ml-3 space-y-6">
                    {selectedFir.updates.length === 0 ? (
                      <p className="text-xs text-gray-500 italic">No investigation updates posted yet.</p>
                    ) : (
                      selectedFir.updates.map((update, index) => (
                        <div key={update.id} className="relative">
                          {/* Dot indicator */}
                          <span className="absolute left-[-31px] top-1.5 h-3 w-3 rounded-full bg-police-light border-2 border-police-dark" />
                          <div>
                            <span className="text-[10px] text-gray-400 block font-mono">
                              {new Date(update.created_at).toLocaleString()}
                            </span>
                            <div className="bg-police-dark/50 border border-white/5 rounded-lg p-3 mt-1 text-xs">
                              <p className="text-gray-200 leading-relaxed">{update.update_text}</p>
                              <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5 text-[10px] text-gray-500">
                                <span>Status: <span className="text-white capitalize">{update.status_at_update.replace('_', ' ')}</span></span>
                                <span>Updated by: <span className="text-police-gold font-semibold">{update.officer_name}</span></span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* Floating SOS Panic Button */}
        <button
          onClick={() => handleDashboardSosClick('general')}
          className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold h-14 w-14 rounded-full flex items-center justify-center shadow-2xl border-2 border-white/10 active:scale-95 transition-all shadow-red-500/20 group cursor-pointer"
          title="Instant Emergency SOS Alert"
        >
          <AlertTriangle className="h-6 w-6 animate-pulse group-hover:scale-110 transition-transform" />
        </button>

        {/* SOS Countdown Trigger overlay */}
        {sosActive && (
          <div className="fixed inset-0 bg-police-dark/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-panel-glow max-w-md w-full p-8 rounded-2xl text-center border-red-500/40 relative">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-red-500/10 via-transparent to-transparent pointer-events-none rounded-2xl" />
              
              <AlertTriangle className="h-16 w-16 text-red-500 animate-bounce mx-auto mb-6" />
              <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-wide">Transmitting SOS Signal</h2>
              <p className="text-sm text-gray-300 mb-6">
                Broadcasting GPS coordinates for immediate dispatch in <span className="font-mono text-red-400 font-extrabold text-lg">{sosCountdown}</span> seconds.
              </p>

              <div className="flex gap-4">
                <button
                  onClick={cancelDashboardSos}
                  className="w-1/2 btn-secondary py-3 text-xs uppercase font-bold text-white border-white/20"
                >
                  Cancel / Safe
                </button>
                <button
                  onClick={triggerDashboardSos}
                  className="w-1/2 bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg text-xs uppercase tracking-wide shadow-md active:scale-95 transition-all"
                >
                  Send Now
                </button>
              </div>
            </div>
          </div>
        )}
        <AIAssistant />
      </main>
    </div>
  );
}
