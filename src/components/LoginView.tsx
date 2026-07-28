/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile } from '../types';
import { KeyRound, ShieldAlert, Heart, User, Check } from 'lucide-react';

interface LoginViewProps {
  profiles: UserProfile[];
  onLogin: (role: 'admin' | 'member', memberId?: string) => void;
  addToast: (text: string, type: 'success' | 'error' | 'info') => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ profiles, onLogin, addToast }) => {
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [code, setCode] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [isAdminMode, setIsAdminMode] = useState(false);

  const handleMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      addToast('Please choose a family member first.', 'error');
      return;
    }

    if (code.trim() === selectedUser.loginCode) {
      addToast(`Switched to ${selectedUser.name}'s Health Dashboard.`, 'success');
      onLogin('member', selectedUser.id);
    } else {
      addToast('Incorrect 4-digit security code. Please check with your Admin.', 'error');
    }
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Default easy master code "0000" for the preview and convenience
    if (adminPassword.trim() === '0000' || adminPassword.trim().toLowerCase() === 'admin') {
      addToast('Welcome Back, Family Admin!', 'success');
      onLogin('admin');
    } else {
      addToast('Invalid Admin Master Password. (Try "0000" or "admin")', 'error');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-10 px-4 relative">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-md w-full glass-card p-8 md:p-10"
      >
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-amber-50/80 text-amber-600 mb-3 border border-amber-200/40">
            <Heart className="w-7 h-7 fill-amber-500/10" />
          </div>
          <h1 className="text-2xl font-display font-extrabold tracking-tight text-stone-800">
            Niramaya Wellness
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Indian Family Well-Being Dashboard
          </p>
        </div>

        {/* Tab selector */}
        <div className="flex bg-stone-900/5 backdrop-blur-xs p-1 rounded-2xl mb-6 border border-white/40">
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(false);
              setSelectedUser(null);
              setCode('');
            }}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all ${
              !isAdminMode
                ? 'bg-white/80 text-stone-800 shadow-xs border border-white/60'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Family Members
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(true);
              setAdminPassword('');
            }}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all ${
              isAdminMode
                ? 'bg-white/80 text-stone-800 shadow-xs border border-white/60'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Admin Control
          </button>
        </div>

        {!isAdminMode ? (
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
              Select Your Profile to Log In:
            </h2>

            {/* Profile Grid */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {profiles.map((profile, idx) => {
                const isSelected = selectedUser?.id === profile.id;
                return (
                  <button
                    key={`login-profile-${profile.id || idx}`}
                    onClick={() => {
                      setSelectedUser(profile);
                      setCode('');
                    }}
                    className={`flex flex-col items-center p-3 rounded-2xl border text-center transition-all ${
                      isSelected
                        ? 'border-amber-500/80 bg-amber-50/50 shadow-xs scale-102 font-bold'
                        : 'border-white/40 bg-white/30 hover:bg-white/50 hover:border-white/60'
                    }`}
                  >
                    <span className="text-3xl mb-2 block">{profile.avatar}</span>
                    <span className="text-xs font-bold text-stone-800 block truncate w-full">
                      {profile.name.split(' ')[0]}
                    </span>
                    <span className="text-[10px] text-stone-500 mt-0.5 block">
                      {profile.relationship}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedUser && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                onSubmit={handleMemberSubmit}
                className="space-y-4"
              >
                <div>
                  <label htmlFor="member-code" className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                    Enter Your 4-Digit Access Code
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <input
                      id="member-code"
                      type="password"
                      maxLength={4}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      placeholder={`Try "${selectedUser.loginCode}" for ${selectedUser.name.split(' ')[0]}`}
                      className="w-full glass-input rounded-xl py-3 pl-10 pr-4 text-center font-mono text-lg tracking-widest text-stone-800"
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1 text-center">
                    (Mid-50s friendly: simple pin codes assigned by Admin)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={code.length < 4}
                  className="w-full bg-stone-900 hover:bg-stone-800 text-white font-semibold py-3 px-4 rounded-xl transition-all shadow-xs disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 touch-target"
                >
                  <Check className="w-4 h-4" /> Access Health Dashboard
                </button>
              </motion.form>
            )}
          </div>
        ) : (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                Master Admin Password
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">
                  <User className="w-4 h-4" />
                </span>
                <input
                  id="admin-pass"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Try '0000' or 'admin'"
                  className="w-full glass-input rounded-xl py-3 pl-10 pr-4 text-stone-800 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-stone-900 hover:bg-stone-800 text-white font-semibold py-3 px-4 rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 touch-target"
            >
              Unlock Master Admin Panel
            </button>

            <div className="p-4 rounded-2xl bg-white/30 border border-white/50 backdrop-blur-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-stone-600 leading-relaxed">
                <strong>Admin powers:</strong> Configure Indian wellness meals, assign tablets/dry fruits, update physical therapy logs, and review member change requests.
              </div>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};
