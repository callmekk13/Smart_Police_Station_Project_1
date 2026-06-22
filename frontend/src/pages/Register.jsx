import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, User, Mail, Lock, Phone, MapPin, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../api';

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    full_name: '',
    phone: '',
    address: '',
    role: 'citizen'
  });
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/register', formData);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Registration failed. Please check your entries.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-police-dark flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background circles */}
      <div className="absolute top-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-police-steel/10 blur-[150px]" />
      <div className="absolute bottom-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-police-light/10 blur-[150px]" />

      <div className="w-full max-w-2xl glass-panel-glow rounded-2xl overflow-hidden z-10">
        
        {/* Banner */}
        <div className="bg-gradient-to-r from-police-navy to-police-dark p-6 border-b border-white/5 flex items-center gap-3">
          <Shield className="h-8 w-8 text-police-gold" />
          <div>
            <h1 className="text-lg font-bold tracking-wide text-white">NAGPUR POLICE</h1>
            <p className="text-xs text-police-light uppercase tracking-wider font-semibold">Citizen Registration</p>
          </div>
        </div>

        <div className="p-8 bg-police-navy/35">
          {error && (
            <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-200 text-xs rounded-lg p-3 flex items-start gap-2 animate-shake">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs rounded-lg p-3 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Registration successful! Redirecting to login...</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">
                Full Name *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  name="full_name"
                  required
                  placeholder="Enter your full name"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">
                Username *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  name="username"
                  required
                  placeholder="Choose username"
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">
                Email Address *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">
                Password *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="Choose secure password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">
                Phone Number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Phone className="h-4 w-4" />
                </span>
                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-1">
                Residential Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-2 left-0 pl-3 text-gray-400">
                  <MapPin className="h-4 w-4" />
                </span>
                <textarea
                  name="address"
                  rows="3"
                  placeholder="Enter your street address, area and pincode"
                  value={formData.address}
                  onChange={handleChange}
                  className="w-full bg-police-dark/70 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 transition-colors"
                />
              </div>
            </div>

            <div className="md:col-span-2 mt-4">
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 rounded-lg font-bold text-sm tracking-wider uppercase transition-all duration-200 shadow-md ${
                  loading
                    ? 'bg-police-steel text-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-police-light to-police-steel text-police-dark hover:brightness-110'
                }`}
              >
                {loading ? 'Creating Account...' : 'Register as Citizen'}
              </button>
              
              <p className="text-center text-xs text-gray-400 mt-4">
                Already registered?{' '}
                <Link to="/login" className="text-police-light hover:underline font-semibold">
                  Sign In here
                </Link>
              </p>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
