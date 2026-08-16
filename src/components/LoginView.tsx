import React, { useState, useEffect } from 'react';
import { Smartphone, Lock, User, Eye, EyeOff, ShieldCheck, LogIn, CheckSquare, Square } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [userId, setUserId] = useState(() => {
    return sessionStorage.getItem('az_remember') === 'true' ? sessionStorage.getItem('az_rem_user') || '' : '';
  });
  const [password, setPassword] = useState(() => {
    return sessionStorage.getItem('az_remember') === 'true' ? sessionStorage.getItem('az_rem_pass') || '' : '';
  });
  const [rememberMe, setRememberMe] = useState(() => {
    return sessionStorage.getItem('az_remember') === 'true';
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanUser = userId.trim();
    const cleanPass = password.trim();

    if ((cleanUser === 'Azhagu' || cleanUser.toLowerCase() === 'azhagu') && cleanPass === 'Azhagu@26') {
      if (rememberMe) {
        sessionStorage.setItem('az_remember', 'true');
        sessionStorage.setItem('az_rem_user', cleanUser);
        sessionStorage.setItem('az_rem_pass', cleanPass);
      } else {
        sessionStorage.removeItem('az_remember');
        sessionStorage.removeItem('az_rem_user');
        sessionStorage.removeItem('az_rem_pass');
      }

      // Keep authentication in the active browser session only.
      sessionStorage.setItem('az_logged_in', 'true');
      onLoginSuccess();
    } else {
      setErrorMessage('Invalid User ID or Password! Please check your credentials.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Decorative Gradient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-amber-500/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Login Box */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 sm:p-10 relative z-10 border border-slate-100">
        {/* Brand Header & Logo */}
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center justify-center transform hover:scale-105 transition-transform">
            <img 
              src="/logo.png" 
              alt="Azhagu Accessories Logo" 
              className="w-28 h-28 sm:w-32 sm:h-32 object-contain"
              onError={(e) => {
                // Fallback if logo fails to load
                (e.target as HTMLElement).style.display = 'none';
              }} 
            />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0A2540] tracking-tight">
              Azhagu Accessories & Mobiles
            </h1>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-bold text-center animate-shake">
            {errorMessage}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          {/* User ID Field */}
          <div>
            <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1.5 tracking-wider">
              User ID
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter User ID"
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#0B5ED7] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1.5 tracking-wider">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                required
                className="w-full pl-10 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#0B5ED7] focus:bg-white transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center justify-between pt-1">
            <label
              onClick={() => setRememberMe(!rememberMe)}
              className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-600 select-none hover:text-slate-900"
            >
              {rememberMe ? (
                <CheckSquare className="w-4 h-4 text-[#0B5ED7]" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Remember me</span>
            </label>
          </div>

          {/* Login Submit Button */}
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-[#0B5ED7] to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-extrabold py-3.5 px-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 active:scale-98 transition-all"
          >
            <LogIn className="w-4 h-4" />
            <span>Login to POS System</span>
          </button>
        </form>

        {/* Footer Info */}
        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <p className="text-[11px] font-bold text-slate-400 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secured POS Authentication • v2.0</span>
          </p>
        </div>
      </div>
    </div>
  );
};
