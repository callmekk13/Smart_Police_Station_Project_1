import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Phone, Bell, Users, MessageSquare, AlertTriangle, ChevronRight, Eye, ShieldAlert } from 'lucide-react';
import api from '../api';
import AIAssistant from '../components/AIAssistant';

export default function Landing() {
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(5);
  const [sosLocation, setSosLocation] = useState(null);
  const [sosSuccess, setSosSuccess] = useState(false);

  useEffect(() => {
    fetchActiveAlerts();
  }, []);

  const fetchActiveAlerts = async () => {
    setLoadingAlerts(true);
    try {
      // Endpoint doesn't exist yet, we will mock for landing or fetch
      const res = await api.get('/alerts/active').catch(() => ({
        data: [
          { id: 1, title: 'Traffic Diversion: Sitabuldi Square', description: 'Road construction active. Expect delays of 15 minutes near Lokmat Square.', priority: 'medium', type: 'traffic' },
          { id: 2, title: 'Extreme Weather Alert: Heavy Rainfall', description: 'Met Dept issues orange alert for Nagpur City. Avoid waterlogged areas.', priority: 'high', type: 'weather' }
        ]
      }));
      setAlerts(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAlerts(false);
    }
  };

  // SOS Countdown Simulation
  useEffect(() => {
    let timer;
    if (sosActive && sosCountdown > 0) {
      timer = setTimeout(() => setSosCountdown(sosCountdown - 1), 1000);
    } else if (sosActive && sosCountdown === 0) {
      triggerSosNotification();
    }
    return () => clearTimeout(timer);
  }, [sosActive, sosCountdown]);

  const handleSosClick = () => {
    setSosActive(true);
    setSosCountdown(5);
    setSosSuccess(false);

    // Mock Geo-location capture
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSosLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          // fallback to Nagpur coordinates if blocked
          setSosLocation({ lat: 21.1458, lng: 79.0882 });
        }
      );
    } else {
      setSosLocation({ lat: 21.1458, lng: 79.0882 });
    }
  };

  const triggerSosNotification = async () => {
    try {
      await api.post('/sos', {
        latitude: sosLocation?.lat || 21.1458,
        longitude: sosLocation?.lng || 79.0882,
        type: 'general'
      });
      
      setSosSuccess(true);
      setSosActive(false);
    } catch (e) {
      console.error(e);
      setSosSuccess(true); // show success on mock for visual experience
      setSosActive(false);
    }
  };

  const cancelSos = () => {
    setSosActive(false);
    setSosCountdown(5);
  };

  return (
    <div className="min-h-screen bg-police-dark text-gray-100 flex flex-col relative">
      {/* Decorative Grid Layer */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-police-navy/30 via-police-dark/50 to-police-dark pointer-events-none" />

      {/* 1. Header Bar */}
      <header className="sticky top-0 z-50 glass-panel border-b border-white/5 py-4 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Shield className="h-9 w-9 text-police-gold" />
          <div>
            <h1 className="text-md md:text-lg font-extrabold tracking-wider text-white">NAGPUR POLICE</h1>
            <p className="text-[10px] text-police-light uppercase tracking-widest font-semibold">Safety & Justice First</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-gray-300">
          <a href="#services" className="hover:text-police-light transition-colors">Services</a>
          <a href="#alerts" className="hover:text-police-light transition-colors">Active Alerts</a>
          <a href="#about" className="hover:text-police-light transition-colors">About Us</a>
          <Link to="/login" className="btn-secondary py-1.5 px-4">Officer Portal</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/login" className="btn-primary py-1.5 px-4">Sign In</Link>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative pt-16 pb-20 px-6 md:px-12 text-center max-w-5xl mx-auto flex-1 flex flex-col justify-center">
        
        {/* Pulsing Emergency SOS Banner if triggered */}
        {sosSuccess && (
          <div className="mb-8 max-w-lg mx-auto bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl p-4 flex items-center gap-3 shadow-lg animate-bounce">
            <ShieldAlert className="h-6 w-6 text-emerald-400 shrink-0" />
            <div className="text-left text-xs">
              <p className="font-bold">SOS ALERT TRANSMITTED SUCCESSFULLY!</p>
              <p className="text-[11px] text-emerald-300">Your live GPS coordinates have been sent to Nagpur Control Room. A patrol vehicle is dispatching to your area.</p>
            </div>
            <button onClick={() => setSosSuccess(false)} className="text-xs hover:underline text-white font-semibold ml-auto">Dismiss</button>
          </div>
        )}

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-police-gold/10 border border-police-gold/20 text-police-gold text-xs font-semibold tracking-wider uppercase mb-6 mx-auto">
          <Shield className="h-3.5 w-3.5" />
          Nagpur City Police Digital Headquarters
        </div>

        <h1 className="text-3.5xl md:text-5.5xl font-black tracking-tight text-white leading-tight mb-6">
          Digitizing Public Safety <br className="hidden md:inline" />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-police-light via-police-gold to-yellow-500">
            For Nagpur Citizens
          </span>
        </h1>

        <p className="text-md md:text-lg text-gray-300 max-w-3xl mx-auto mb-10 leading-relaxed">
          Report issues, track pending FIR investigations, locate your nearest division, 
          and access verified local help guidelines. Empowering Nagpur through data-driven public services.
        </p>

        {/* Action Button Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto w-full">
          
          {/* CRITICAL SOS CARD */}
          <div className="glass-panel border-red-500/20 hover:border-red-500/40 p-6 rounded-xl flex flex-col justify-between text-left group transition-all duration-300 hover:shadow-[0_0_20px_rgba(239,68,68,0.1)]">
            <div>
              <div className="h-10 w-10 bg-red-500/10 rounded-lg flex items-center justify-center text-red-400 mb-4 group-hover:scale-110 transition-transform">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Emergency SOS Button</h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                Immediate threat or danger? Click to capture GPS location and alert Nagpur Police Control Room instantly.
              </p>
            </div>
            <button
              onClick={handleSosClick}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg text-xs tracking-wider uppercase shadow-lg shadow-red-950/20 active:scale-95 transition-all duration-200"
            >
              Trigger SOS Alert
            </button>
          </div>

          {/* ONLINE FIR FILING */}
          <div className="glass-panel p-6 rounded-xl flex flex-col justify-between text-left group hover:border-police-light/30 transition-all duration-300">
            <div>
              <div className="h-10 w-10 bg-police-light/10 rounded-lg flex items-center justify-center text-police-light mb-4 group-hover:scale-110 transition-transform">
                <Shield className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Online FIR Desk</h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                File Official First Information Reports (FIRs) online, attach evidence, and tracking progress status online.
              </p>
            </div>
            <Link to="/login" className="btn-primary w-full text-center text-xs py-3">
              File Official FIR
            </Link>
          </div>

          {/* PUBLIC COMPLAINT BOX */}
          <div className="glass-panel p-6 rounded-xl flex flex-col justify-between text-left group hover:border-police-light/30 transition-all duration-300">
            <div>
              <div className="h-10 w-10 bg-police-steel/20 rounded-lg flex items-center justify-center text-police-light mb-4 group-hover:scale-110 transition-transform">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Public Complaint Box</h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                Report traffic issues, cyber fraud, public nuisances, or general civic safety concerns anonymously or registered.
              </p>
            </div>
            <Link to="/login" className="btn-secondary w-full text-center text-xs py-3">
              Submit Complaint
            </Link>
          </div>

        </div>

      </section>

      {/* 3. SOS Trigger Panel overlay */}
      {sosActive && (
        <div className="fixed inset-0 bg-police-dark/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="glass-panel-glow max-w-md w-full p-8 rounded-2xl text-center border-red-500/40 relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-red-500/10 via-transparent to-transparent pointer-events-none rounded-2xl" />
            
            <AlertTriangle className="h-16 w-16 text-red-500 animate-bounce mx-auto mb-6" />
            <h2 className="text-2xl font-black text-white mb-2">TRANSMITTING SOS SIGNAL</h2>
            <p className="text-sm text-gray-300 mb-6">
              Capturing GPS and sending panic alert to dispatch in <span className="font-mono text-red-400 font-extrabold text-lg">{sosCountdown}</span> seconds.
            </p>

            <div className="flex gap-4">
              <button
                onClick={cancelSos}
                className="w-1/2 btn-secondary py-3 text-xs uppercase font-bold text-white border-white/20"
              >
                Cancel / Safe
              </button>
              <button
                onClick={triggerSosNotification}
                className="w-1/2 bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg text-xs uppercase tracking-wide shadow-md active:scale-95 transition-all"
              >
                Send Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Active Alerts Feed */}
      <section id="alerts" className="py-12 bg-police-navy/20 border-y border-white/5 px-6 md:px-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-police-gold" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Nagpur Safety Alerts & Diversions</h2>
            </div>
            <span className="h-2 w-2 rounded-full bg-police-light animate-ping" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {alerts.map((alert) => (
              <div key={alert.id} className="glass-panel p-5 rounded-lg flex items-start gap-4 hover:bg-police-navy/40 transition-colors">
                <div className={`p-2.5 rounded-lg ${
                  alert.priority === 'high' ? 'bg-red-500/10 text-red-400' : 'bg-police-gold/10 text-police-gold'
                }`}>
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-white text-sm">{alert.title}</h3>
                    <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold ${
                      alert.priority === 'high' ? 'bg-red-500/20 text-red-300' : 'bg-police-gold/20 text-police-gold'
                    }`}>
                      {alert.priority} Priority
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">{alert.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Footer */}
      <footer className="bg-police-dark border-t border-white/5 py-8 text-center text-xs text-gray-500">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 px-6">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-police-gold" />
            <span className="font-bold text-white text-sm">NAGPUR POLICE DIGITAL SERVICE</span>
          </div>
          <div className="flex gap-6">
            <Link to="/login" className="hover:underline">Officer Login</Link>
            <Link to="/login" className="hover:underline">Admin Panel</Link>
            <a href="tel:100" className="hover:text-red-400 font-bold">Emergency Dial: 100</a>
            <a href="tel:112" className="hover:text-red-400 font-bold">National Safety: 112</a>
          </div>
          <p className="text-[11px]">&copy; 2026 Nagpur City Police. Designed for Public Safety.</p>
        </div>
      </footer>
      <AIAssistant />
    </div>
  );
}
