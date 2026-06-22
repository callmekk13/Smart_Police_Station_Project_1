import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, User, Landmark, Key, Mail, AlertCircle, Eye, EyeOff } from 'lucide-react';
import api from '../api';

export default function Login() {
  const [activeTab, setActiveTab] = useState('citizen'); // citizen, officer, admin
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', {
        username,
        password,
        role: activeTab
      });

      const { token, user } = response.data;
      localStorage.setItem('sps_token', token);
      localStorage.setItem('sps_user', JSON.stringify(user));

      // Redirect based on role
      if (user.role === 'admin') {
        navigate('/admin');
      } else if (user.role === 'officer') {
        navigate('/officer');
      } else {
        navigate('/citizen');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (userRole) => {
    if (userRole === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else if (userRole === 'officer') {
      setUsername('officer_sharma');
      setPassword('officer123');
    } else {
      setUsername('citizen_kartikey');
      setPassword('citizen123');
    }
  };

  return (
    <div className="min-h-screen bg-police-dark flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-police-steel/10 blur-[150px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-police-light/10 blur-[150px]" />

      {/* Main Container */}
      <div className="w-full max-w-4xl glass-panel-glow rounded-2xl overflow-hidden flex flex-col md:flex-row z-10">
        
        {/* Left Side: Information & Branding */}
        <div className="md:w-1/2 bg-gradient-to-br from-police-navy to-police-dark p-8 md:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/5">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <Shield className="h-10 w-10 text-police-gold animate-pulse" />
              <div>
                <h1 className="text-xl font-bold tracking-wider text-white">NAGPUR POLICE</h1>
                <p className="text-xs text-police-light uppercase tracking-widest font-semibold">Public Safety Portal</p>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Smart Police Station & Public Safety</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              Welcome to the digital public service and security dashboard for Nagpur City. 
              Register complaints, file official FIRs, track investigations, and access instant emergency resources.
            </p>
          </div>

          {/* Quick-fill Helper for developers */}
          <div className="mt-8 bg-white/5 border border-white/10 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-police-gold uppercase tracking-widest mb-2">Demo Accounts</h3>
            <div className="space-y-2 text-xs">
              <button 
                type="button" 
                onClick={() => { setActiveTab('citizen'); fillCredentials('citizen'); }}
                className="flex justify-between w-full hover:text-police-light text-gray-300 transition-colors"
              >
                <span>Citizen: citizen_kartikey</span>
                <span className="text-police-steel font-mono">citizen123</span>
              </button>
              <button 
                type="button" 
                onClick={() => { setActiveTab('officer'); fillCredentials('officer'); }}
                className="flex justify-between w-full hover:text-police-light text-gray-300 transition-colors"
              >
                <span>Officer: officer_sharma</span>
                <span className="text-police-steel font-mono">officer123</span>
              </button>
              <button 
                type="button" 
                onClick={() => { setActiveTab('admin'); fillCredentials('admin'); }}
                className="flex justify-between w-full hover:text-police-light text-gray-300 transition-colors"
              >
                <span>Administrator: admin</span>
                <span className="text-police-steel font-mono">admin123</span>
              </button>
            </div>
          </div>
          
          <p className="text-xs text-gray-500 mt-6">&copy; 2026 Nagpur City Police. All Rights Reserved.</p>
        </div>

        {/* Right Side: Tabbed Login Form */}
        <div className="md:w-1/2 p-8 md:p-12 bg-police-navy/40 flex flex-col justify-center">
          <div className="mb-6 text-center">
            <h3 className="text-xl font-bold text-white">Sign In</h3>
            <p className="text-xs text-gray-400 mt-1">Select your access portal to continue</p>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-police-dark rounded-lg mb-6 border border-white/5">
            <button
              onClick={() => { setActiveTab('citizen'); setError(''); }}
              className={`py-2 text-xs font-medium rounded-md transition-all flex flex-col items-center gap-1 ${
                activeTab === 'citizen' ? 'bg-police-steel text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <User className="h-4 w-4" />
              Citizen
            </button>
            <button
              onClick={() => { setActiveTab('officer'); setError(''); }}
              className={`py-2 text-xs font-medium rounded-md transition-all flex flex-col items-center gap-1 ${
                activeTab === 'officer' ? 'bg-police-steel text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Shield className="h-4 w-4" />
              Officer
            </button>
            <button
              onClick={() => { setActiveTab('admin'); setError(''); }}
              className={`py-2 text-xs font-medium rounded-md transition-all flex flex-col items-center gap-1 ${
                activeTab === 'admin' ? 'bg-police-steel text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Landmark className="h-4 w-4" />
              Admin
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded-lg p-3 flex items-start gap-2 animate-shake">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1.5">
                Username
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder={`Enter ${activeTab} username`}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-widest">
                  Password
                </label>
                <Link to="#" className="text-xs text-police-light hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                  <Key className="h-4 w-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-lg font-bold text-sm tracking-wider uppercase transition-all duration-200 mt-6 shadow-lg ${
                loading
                  ? 'bg-police-steel text-gray-400 cursor-not-allowed'
                  : activeTab === 'citizen'
                  ? 'bg-gradient-to-r from-police-light to-police-steel text-police-dark hover:brightness-110'
                  : 'bg-gradient-to-r from-police-gold to-yellow-500 text-police-dark hover:brightness-110'
              }`}
            >
              {loading ? 'Authenticating...' : `Enter ${activeTab} Portal`}
            </button>
          </form>

          {activeTab === 'citizen' && (
            <p className="text-center text-xs text-gray-400 mt-6">
              New citizen user?{' '}
              <Link to="/register" className="text-police-light hover:underline font-semibold">
                Create an account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
