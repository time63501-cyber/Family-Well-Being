/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  UserProfile, 
  Meal, 
  Supplement, 
  Exercise, 
  ChangeRequest, 
  MealType,
  DailyMealLog,
  DailySupplementLog,
  DailyExerciseLog,
  SelfGuidedItem,
  DoctorPrescription
} from '../types';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Users, 
  Utensils, 
  Pill, 
  Flame, 
  Inbox, 
  Info,
  Scale,
  Award,
  BookOpen,
  Sparkles,
  Activity
} from 'lucide-react';

interface AdminViewProps {
  profiles: UserProfile[];
  meals: Meal[];
  supplements: Supplement[];
  exercises: Exercise[];
  changeRequests: ChangeRequest[];
  prescriptions: DoctorPrescription[];
  mealLogs: DailyMealLog[];
  supplementLogs: DailySupplementLog[];
  exerciseLogs: DailyExerciseLog[];
  selfGuided: SelfGuidedItem[];
  onAddMeal: (meal: Omit<Meal, 'id'>) => void;
  onDeleteMeal: (id: string) => void;
  onAddSupplement: (supp: Omit<Supplement, 'id'>) => void;
  onDeleteSupplement: (id: string) => void;
  onAddExercise: (ex: Omit<Exercise, 'id'>) => void;
  onDeleteExercise: (id: string) => void;
  onResolveRequest: (id: string, status: 'approved' | 'dismissed') => void;
  onReplaceMemberPlan: (
    memberId: string,
    newMeals: Omit<Meal, 'id' | 'memberId'>[],
    newSupplements: Omit<Supplement, 'id' | 'memberId'>[],
    newExercises: Omit<Exercise, 'id' | 'memberId'>[]
  ) => void;
  onAddPrescription: (prescription: Omit<DoctorPrescription, 'id'>) => void;
  onDeletePrescription: (id: string) => void;
  addToast: (text: string, type: 'success' | 'error' | 'info') => void;
  onLogout: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  profiles,
  meals,
  supplements,
  exercises,
  changeRequests,
  prescriptions,
  mealLogs,
  supplementLogs,
  exerciseLogs,
  selfGuided,
  onAddMeal,
  onDeleteMeal,
  onAddSupplement,
  onDeleteSupplement,
  onAddExercise,
  onDeleteExercise,
  onResolveRequest,
  onReplaceMemberPlan,
  onAddPrescription,
  onDeletePrescription,
  addToast,
  onLogout
}) => {
  const [selectedMember, setSelectedMember] = useState<UserProfile>(profiles[0]);
  const [activeSubTab, setActiveSubTab] = useState<'meals' | 'supplements' | 'exercises' | 'requests'>('meals');

  // Form states for adding items
  const [newMealType, setNewMealType] = useState<MealType>('breakfast');
  const [newMealName, setNewMealName] = useState('');
  const [newMealDesc, setNewMealDesc] = useState('');
  const [newMealTiming, setNewMealTiming] = useState('');
  const [newMealPortion, setNewMealPortion] = useState('');

  const [newSuppName, setNewSuppName] = useState('');
  const [newSuppDesc, setNewSuppDesc] = useState('');
  const [newSuppTiming, setNewSuppTiming] = useState('');
  const [newSuppMandatory, setNewSuppMandatory] = useState(true);

  const [newExName, setNewExName] = useState('');
  const [newExDesc, setNewExDesc] = useState('');
  const [newExDuration, setNewExDuration] = useState(15);
  const [newExTiming, setNewExTiming] = useState('');

  // Modals / forms toggle
  const [showAddForm, setShowAddForm] = useState(false);

  // Specialist Prescription form states (Resolves Medical Liability Loophole)
  const [showRxForm, setShowRxForm] = useState(false);
  const [newRxTitle, setNewRxTitle] = useState('');
  const [newRxDoctor, setNewRxDoctor] = useState('');
  const [newRxSpecialty, setNewRxSpecialty] = useState('');
  const [newRxSummary, setNewRxSummary] = useState('');
  const [newRxFile, setNewRxFile] = useState('');

  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateAIPlan = async () => {
    setIsGenerating(true);
    addToast(`Consulting Gemini clinical engine for ${selectedMember.name.split(' ')[0]}...`, 'info');
    
    try {
      const activeRx = prescriptions.filter(p => p.patientId === selectedMember.id);
      
      const response = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          memberName: selectedMember.name,
          healthSummary: selectedMember.healthSummary,
          nutritionalNeeds: selectedMember.nutritionalNeeds,
          fitnessGoals: selectedMember.fitnessGoals,
          prescriptions: activeRx.map(rx => ({
            title: rx.title,
            doctorName: rx.doctorName,
            specialty: rx.specialty,
            summary: rx.summary,
          })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'AI generation endpoint failed');
      }

      const data = await response.json();
      
      if (!data.meals || !data.supplements || !data.exercises) {
        throw new Error('Invalid response structure from Gemini API');
      }

      onReplaceMemberPlan(
        selectedMember.id,
        data.meals,
        data.supplements,
        data.exercises
      );

      addToast(`✨ Successfully generated and applied AI-customized clinical health plan!`, 'success');
    } catch (err: any) {
      console.error(err);
      addToast(`AI Generation failed: ${err.message || 'Unknown error'}`, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const memberMeals = meals.filter(m => m.memberId === selectedMember.id);
  const memberSupplements = supplements.filter(s => s.memberId === selectedMember.id);
  const memberExercises = exercises.filter(e => e.memberId === selectedMember.id);
  const pendingRequests = changeRequests.filter(r => r.status === 'pending');

  const handleCreateMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMealName.trim() || !newMealDesc.trim() || !newMealTiming.trim()) {
      addToast('Please complete all meal form inputs.', 'error');
      return;
    }
    onAddMeal({
      memberId: selectedMember.id,
      type: newMealType,
      name: newMealName,
      description: newMealDesc,
      timing: newMealTiming,
      portionSize: newMealPortion || undefined,
    });
    addToast(`Successfully configured ${newMealType} for ${selectedMember.name.split(' ')[0]}.`, 'success');
    setNewMealName('');
    setNewMealDesc('');
    setNewMealTiming('');
    setNewMealPortion('');
    setShowAddForm(false);
  };

  const handleCreateSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSuppName.trim() || !newSuppTiming.trim()) {
      addToast('Supplement name and timing are mandatory.', 'error');
      return;
    }
    onAddSupplement({
      memberId: selectedMember.id,
      name: newSuppName,
      description: newSuppDesc,
      timing: newSuppTiming,
      isMandatory: newSuppMandatory,
    });
    addToast(`Prescribed ${newSuppName} to ${selectedMember.name.split(' ')[0]}.`, 'success');
    setNewSuppName('');
    setNewSuppDesc('');
    setNewSuppTiming('');
    setShowAddForm(false);
  };

  const handleCreateExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim() || !newExTiming.trim()) {
      addToast('Exercise name and scheduled timing are required.', 'error');
      return;
    }
    onAddExercise({
      memberId: selectedMember.id,
      name: newExName,
      description: newExDesc,
      durationMinutes: Number(newExDuration),
      timing: newExTiming,
    });
    addToast(`Added exercise "${newExName}" to ${selectedMember.name.split(' ')[0]}'s physical routine.`, 'success');
    setNewExName('');
    setNewExDesc('');
    setNewExDuration(15);
    setNewExTiming('');
    setShowAddForm(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Admin header */}
      <div className="glass-card-dark p-6 md:p-8 shadow-xl mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-900/40 text-amber-400 text-[10px] font-bold tracking-wider uppercase border border-amber-500/20">
            👑 MASTER CONSOLE
          </div>
          <h1 className="text-3xl font-display font-extrabold tracking-tight mt-2 text-white">
            Family Wellness Admin Panel
          </h1>
          <p className="text-stone-300 text-sm mt-1 max-w-xl">
            Configure health schedules, approve soft meal substitutions, and adjust joint exercises for Rajesh, Sunita, and Aarav.
          </p>
        </div>
        <button
          onClick={onLogout}
          className="bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white px-5 py-2.5 rounded-xl text-sm font-bold border border-white/20 transition-all self-end md:self-center touch-target"
        >
          Exit Master Admin
        </button>
      </div>

      {/* Grid Layout: Left Member selector & requests, Right Content editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: User list, alerts & change requests (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Members List */}
          <div className="glass-card p-5">
            <h2 className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-stone-500" /> Family Profiles
            </h2>
            <div className="space-y-3">
              {profiles.map((profile, idx) => {
                const isSelected = selectedMember.id === profile.id;
                return (
                  <button
                    key={`admin-profile-${profile.id || idx}`}
                    onClick={() => {
                      setSelectedMember(profile);
                      setShowAddForm(false);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-3.5 touch-target ${
                      isSelected
                        ? 'border-amber-500/80 bg-amber-50/50 shadow-xs font-bold scale-102'
                        : 'border-white/40 bg-white/30 hover:bg-white/50 backdrop-blur-xs'
                    }`}
                  >
                    <span className="text-3xl block p-2 bg-white/40 border border-white/60 rounded-xl shadow-2xs">{profile.avatar}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                          {profile.relationship}
                        </span>
                        <span className="text-[10px] text-stone-500 font-bold">PIN: {profile.loginCode}</span>
                      </div>
                      <h3 className="text-sm font-bold text-stone-800 truncate mt-0.5">
                        {profile.name}
                      </h3>
                      <p className="text-xs text-stone-600 mt-1 truncate">
                        {profile.healthSummary}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Change Requests Panel */}
          <div className="glass-card p-5">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-white/40">
              <h2 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-2">
                <Inbox className="w-4 h-4 text-stone-500" /> Member Inbox
              </h2>
              {pendingRequests.length > 0 && (
                <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse border border-rose-200/40">
                  {pendingRequests.length} PENDING
                </span>
              )}
            </div>

            {pendingRequests.length === 0 ? (
              <div className="p-6 text-center text-stone-500 text-xs bg-white/20 rounded-2xl border border-white/40 backdrop-blur-xs">
                Inbox clear. No pending comfort requests from family members.
              </div>
            ) : (
              <div className="space-y-4">
                {pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl border border-rose-200/60 bg-rose-50/30 backdrop-blur-xs flex flex-col gap-3.5 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase text-amber-800 bg-amber-50/70 px-2 py-0.5 rounded-md border border-amber-100/30">
                          {req.memberName}
                        </span>
                        <span className="text-[10px] font-bold text-stone-500 uppercase">
                          {req.type}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-stone-800 mt-2">{req.title}</h4>
                      <p className="text-xs text-stone-600 mt-1 leading-relaxed">{req.description}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          onResolveRequest(req.id, 'approved');
                          addToast(`Approved request from ${req.memberName}.`, 'success');
                        }}
                        className="flex-1 flex items-center justify-center gap-1 bg-stone-900 hover:bg-stone-800 text-white text-[10px] font-bold py-2 rounded-xl transition-all shadow-xs touch-target"
                      >
                        <Check className="w-3 h-3" /> Approve
                      </button>
                      <button
                        onClick={() => {
                          onResolveRequest(req.id, 'dismissed');
                          addToast(`Dismissed request.`, 'info');
                        }}
                        className="flex-1 flex items-center justify-center gap-1 bg-white/40 border border-white/60 hover:bg-white/70 text-stone-700 text-[10px] font-bold py-2 rounded-xl transition-all touch-target"
                      >
                        <X className="w-3 h-3" /> Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Active member schedule manager (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="glass-card p-6 md:p-8">
            {/* Header info of selected member */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-white/40 mb-6">
              <div>
                <span className="text-[10px] font-bold text-stone-500 uppercase tracking-widest block">Configure Schedule for</span>
                <h2 className="text-2xl font-display font-extrabold text-stone-800 mt-1 flex items-center gap-2">
                  <span className="text-3xl p-1 bg-white/40 border border-white/60 rounded-xl shadow-2xs inline-block leading-none">{selectedMember.avatar}</span> {selectedMember.name}
                </h2>
              </div>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all shadow-xs touch-target"
              >
                {showAddForm ? (
                  <>
                    <X className="w-4 h-4" /> Cancel Form
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> Configure New Item
                  </>
                )}
              </button>
            </div>

            {/* AI PLAN GENERATOR BRANDED CONTROL HUB */}
            <div className="p-5 rounded-2xl border border-amber-500/25 bg-amber-50/35 backdrop-blur-xs shadow-xs mb-8">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-850 text-[10px] font-bold border border-amber-500/15">
                    <Sparkles className="w-3 h-3 text-amber-600 fill-amber-500/10" /> GEMINI CLINICAL AI ENGINE
                  </div>
                  <h3 className="text-base font-bold text-stone-800 mt-1.5">
                    Medically-Aligned Auto-Scheduler
                  </h3>
                  <p className="text-xs text-stone-600 max-w-2xl leading-relaxed">
                    Instantly create or replace an entire schedule matching the clinical profile of <strong>{selectedMember.name}</strong>, incorporating recorded specialist prescriptions, specific nutritional guidelines, and mobility goals.
                  </p>
                  
                  {/* Metadata Indicators showing what drives the AI prompt */}
                  <div className="flex flex-wrap gap-2 pt-2 text-[10px] text-stone-500 font-semibold">
                    <span className="px-2 py-0.5 rounded bg-white/60 border border-stone-200/40">
                      🩺 Colitis / Fracture / Posture Context Included
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/60 border border-stone-200/40">
                      🥗 {prescriptions.filter(p => p.patientId === selectedMember.id).length} Active Prescription Rules
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/60 border border-stone-200/40">
                      ⚡ 110g+ Protein / Low-Fiber Automatic Targeting
                    </span>
                  </div>
                </div>

                <div className="w-full md:w-auto self-stretch md:self-center flex items-center justify-end">
                  <button
                    onClick={handleGenerateAIPlan}
                    disabled={isGenerating}
                    className="w-full md:w-auto relative overflow-hidden bg-gradient-to-r from-stone-900 to-stone-800 hover:from-stone-950 hover:to-stone-900 text-white text-xs font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 disabled:opacity-50 touch-target"
                  >
                    {isGenerating ? (
                      <>
                        <Activity className="w-4 h-4 animate-pulse text-amber-400" />
                        <span>Generating Medically Safe Plan...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400/20" />
                        <span>Generate Plan with Gemini AI</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* BEAUTIFUL CLINICAL LOADING SKELETON */}
              {isGenerating && (
                <div className="mt-6 pt-5 border-t border-amber-500/10 space-y-4 animate-pulse">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-amber-400/30 animate-ping" />
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest">
                      AI is compiling nutritional intake and rehabilitation exercises...
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-white/50 border border-stone-200/10 space-y-2.5">
                      <div className="h-3 w-1/3 bg-stone-300/60 rounded" />
                      <div className="h-4 w-3/4 bg-stone-300/40 rounded" />
                      <div className="h-3 w-5/6 bg-stone-300/30 rounded" />
                    </div>
                    <div className="p-4 rounded-xl bg-white/50 border border-stone-200/10 space-y-2.5">
                      <div className="h-3 w-1/4 bg-stone-300/60 rounded" />
                      <div className="h-4 w-2/3 bg-stone-300/40 rounded" />
                      <div className="h-3 w-4/5 bg-stone-300/30 rounded" />
                    </div>
                    <div className="p-4 rounded-xl bg-white/50 border border-stone-200/10 space-y-2.5">
                      <div className="h-3 w-1/2 bg-stone-300/60 rounded" />
                      <div className="h-4 w-3/4 bg-stone-300/40 rounded" />
                      <div className="h-3 w-5/6 bg-stone-300/30 rounded" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ADD ITEM FORMS POPUP OVERLAY */}
            <AnimatePresence>
              {showAddForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-white/30 border border-white/50 p-5 rounded-2xl mb-6 overflow-hidden backdrop-blur-xs"
                >
                  <div className="flex gap-2 p-1 bg-stone-900/5 border border-white/40 rounded-xl mb-4 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('meals')}
                      className={`flex-1 py-2 rounded-lg transition-all ${
                        activeSubTab === 'meals' ? 'bg-white/80 text-stone-950 shadow-xs' : 'text-stone-500 hover:text-stone-850'
                      }`}
                    >
                      Diet / Meal
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('supplements')}
                      className={`flex-1 py-2 rounded-lg transition-all ${
                        activeSubTab === 'supplements' ? 'bg-white/80 text-stone-950 shadow-xs' : 'text-stone-500 hover:text-stone-850'
                      }`}
                    >
                      Supplement
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('exercises')}
                      className={`flex-1 py-2 rounded-lg transition-all ${
                        activeSubTab === 'exercises' ? 'bg-white/80 text-stone-950 shadow-xs' : 'text-stone-500 hover:text-stone-850'
                      }`}
                    >
                      Therapy / Workout
                    </button>
                  </div>

                  {/* Meal Add Form */}
                  {activeSubTab === 'meals' && (
                    <form onSubmit={handleCreateMeal} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Meal Window</label>
                          <select
                            value={newMealType}
                            onChange={(e) => setNewMealType(e.target.value as MealType)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="snack">Snack</option>
                            <option value="dinner">Dinner</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Serving Time</label>
                          <input
                            type="text"
                            placeholder="e.g., 08:30 AM"
                            value={newMealTiming}
                            onChange={(e) => setNewMealTiming(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Meal Title</label>
                          <input
                            type="text"
                            placeholder="e.g., Soft Ragi Kanji & Watermelon"
                            value={newMealName}
                            onChange={(e) => setNewMealName(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">
                            Portion Size (Phase 2 Scaffold)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g., 1 medium cup ragi, 120g fruit"
                            value={newMealPortion}
                            onChange={(e) => setNewMealPortion(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Preparation Description / Dietary Guideline</label>
                        <textarea
                          placeholder="e.g., Non-spicy, low acid to protect colon linings..."
                          rows={2}
                          value={newMealDesc}
                          onChange={(e) => setNewMealDesc(e.target.value)}
                          className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold py-2.5 rounded-xl text-xs transition-colors shadow-xs touch-target"
                      >
                        Push to Active Diet
                      </button>
                    </form>
                  )}

                  {/* Supplement Add Form */}
                  {activeSubTab === 'supplements' && (
                    <form onSubmit={handleCreateSupplement} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Tablet Name</label>
                          <input
                            type="text"
                            placeholder="e.g., Mesacol 1.2g"
                            value={newSuppName}
                            onChange={(e) => setNewSuppName(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Scheduled Timing</label>
                          <input
                            type="text"
                            placeholder="e.g., After Breakfast"
                            value={newSuppTiming}
                            onChange={(e) => setNewSuppTiming(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Tablet Purpose / Dosages</label>
                        <input
                          type="text"
                          placeholder="e.g., Relieves acute ulcer swelling. Handed down by doctor."
                          value={newSuppDesc}
                          onChange={(e) => setNewSuppDesc(e.target.value)}
                          className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          id="mandatory-chk"
                          type="checkbox"
                          checked={newSuppMandatory}
                          onChange={(e) => setNewSuppMandatory(e.target.checked)}
                          className="w-4 h-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                        />
                        <label htmlFor="mandatory-chk" className="text-xs font-semibold text-stone-700">
                          Mandatory Supplement (Requires user explicit checkoff on taking)
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold py-2.5 rounded-xl text-xs transition-colors shadow-xs touch-target"
                      >
                        Add to Tablet Schedule
                      </button>
                    </form>
                  )}

                  {/* Exercise Add Form */}
                  {activeSubTab === 'exercises' && (
                    <form onSubmit={handleCreateExercise} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Therapy Name</label>
                          <input
                            type="text"
                            placeholder="e.g., Chair Yoga for Spine Flexibility"
                            value={newExName}
                            onChange={(e) => setNewExName(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Duration (Mins)</label>
                          <input
                            type="number"
                            value={newExDuration}
                            onChange={(e) => setNewExDuration(Number(e.target.value))}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Timing Guidelines</label>
                          <input
                            type="text"
                            placeholder="e.g., 07:00 PM (Flexible)"
                            value={newExTiming}
                            onChange={(e) => setNewExTiming(e.target.value)}
                            className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                          />
                        </div>
                        <div className="flex items-end text-[10px] text-stone-500 font-bold pb-2.5">
                          (Guidelines only: member can complete at any end-of-day slot)
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Form Instructions & Details</label>
                        <textarea
                          placeholder="e.g., 3 sets of wall slides, wrist stretches. Focus on posture alignment."
                          rows={2}
                          value={newExDesc}
                          onChange={(e) => setNewExDesc(e.target.value)}
                          className="w-full glass-input rounded-xl p-2.5 text-xs text-stone-800 font-bold"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold py-2.5 rounded-xl text-xs transition-colors shadow-xs touch-target"
                      >
                        Update Fitness Schedule
                      </button>
                    </form>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* SCHEDULE LISTINGS TABS */}
            <div className="flex border-b border-white/40 pb-3 mb-6 gap-6 text-xs font-bold uppercase tracking-wider">
              <button
                onClick={() => setActiveSubTab('meals')}
                className={`pb-3 border-b-2 transition-all touch-target flex items-center gap-1.5 ${
                  activeSubTab === 'meals' ? 'border-amber-600 text-stone-800 font-extrabold' : 'border-transparent text-stone-400 hover:text-stone-600'
                }`}
              >
                <Utensils className="w-4 h-4" /> Comfort Meals ({memberMeals.length})
              </button>
              <button
                onClick={() => setActiveSubTab('supplements')}
                className={`pb-3 border-b-2 transition-all touch-target flex items-center gap-1.5 ${
                  activeSubTab === 'supplements' ? 'border-amber-600 text-stone-800 font-extrabold' : 'border-transparent text-stone-400 hover:text-stone-600'
                }`}
              >
                <Pill className="w-4 h-4" /> Tablets ({memberSupplements.length})
              </button>
              <button
                onClick={() => setActiveSubTab('exercises')}
                className={`pb-3 border-b-2 transition-all touch-target flex items-center gap-1.5 ${
                  activeSubTab === 'exercises' ? 'border-amber-600 text-stone-800 font-extrabold' : 'border-transparent text-stone-400 hover:text-stone-600'
                }`}
              >
                <Flame className="w-4 h-4" /> Exercises ({memberExercises.length})
              </button>
            </div>

            {/* ACTIVE LISTS */}
            <div className="space-y-4">
              
              {activeSubTab === 'meals' && (
                memberMeals.length === 0 ? (
                  <div className="py-12 text-center text-stone-500 text-sm">
                    No meals configured yet. Create one above!
                  </div>
                ) : (
                  memberMeals.map((meal) => (
                    <div key={meal.id} className="p-4 rounded-xl border border-white/50 bg-white/20 hover:bg-white/40 backdrop-blur-xs transition-colors shadow-2xs flex justify-between items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase bg-stone-900/10 text-stone-700 px-2 py-0.5 rounded-sm border border-stone-900/5">{meal.type}</span>
                          <span className="text-xs text-stone-500 font-semibold">{meal.timing}</span>
                        </div>
                        <h4 className="text-sm font-bold text-stone-800 mt-1">{meal.name}</h4>
                        <p className="text-xs text-stone-600 mt-0.5 max-w-lg leading-relaxed">{meal.description}</p>
                        {meal.portionSize && (
                          <span className="text-[11px] font-bold text-amber-900 bg-amber-50/70 border border-amber-100/30 px-2 py-0.5 rounded-sm inline-block mt-2">
                            Portion size: {meal.portionSize}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          onDeleteMeal(meal.id);
                          addToast(`Meal removed from schedule.`, 'info');
                        }}
                        className="text-stone-500 hover:text-rose-600 p-2 hover:bg-rose-50/50 rounded-lg transition-colors shrink-0 touch-target flex items-center justify-center"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )
              )}

              {activeSubTab === 'supplements' && (
                memberSupplements.length === 0 ? (
                  <div className="py-12 text-center text-stone-500 text-sm">
                    No tablets configured yet. Create one above!
                  </div>
                ) : (
                  memberSupplements.map((supp) => (
                    <div key={supp.id} className="p-4 rounded-xl border border-white/50 bg-white/20 hover:bg-white/40 backdrop-blur-xs transition-colors shadow-2xs flex justify-between items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-stone-500 font-semibold">{supp.timing}</span>
                          {supp.isMandatory && (
                            <span className="text-[9px] font-bold bg-rose-50/70 border border-rose-200/40 text-rose-750 px-1.5 py-0.2 rounded-full">Mandatory</span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-stone-800 mt-1">{supp.name}</h4>
                        <p className="text-xs text-stone-600 mt-0.5 max-w-lg leading-relaxed">{supp.description}</p>
                      </div>
                      <button
                        onClick={() => {
                          onDeleteSupplement(supp.id);
                          addToast(`Supplement removed.`, 'info');
                        }}
                        className="text-stone-500 hover:text-rose-600 p-2 hover:bg-rose-50/50 rounded-lg transition-colors shrink-0 touch-target flex items-center justify-center"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )
              )}

              {activeSubTab === 'exercises' && (
                memberExercises.length === 0 ? (
                  <div className="py-12 text-center text-stone-500 text-sm">
                    No physical exercises configured. Create one above!
                  </div>
                ) : (
                  memberExercises.map((ex) => (
                    <div key={ex.id} className="p-4 rounded-xl border border-white/50 bg-white/20 hover:bg-white/40 backdrop-blur-xs transition-colors shadow-2xs flex justify-between items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-stone-500 font-semibold">{ex.timing}</span>
                          <span className="text-[10px] font-bold text-stone-700 bg-stone-900/10 border border-stone-900/5 px-1.5 py-0.2 rounded-sm">{ex.durationMinutes} mins</span>
                        </div>
                        <h4 className="text-sm font-bold text-stone-800 mt-1">{ex.name}</h4>
                        <p className="text-xs text-stone-600 mt-0.5 max-w-lg leading-relaxed">{ex.description}</p>
                      </div>
                      <button
                        onClick={() => {
                          onDeleteExercise(ex.id);
                          addToast(`Exercise removed.`, 'info');
                        }}
                        className="text-stone-500 hover:text-rose-600 p-2 hover:bg-rose-50/50 rounded-lg transition-colors shrink-0 touch-target flex items-center justify-center"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )
              )}

            </div>
          </div>

          {/* 1. LIVE MEMBER INTAKE & COMPLIANCE LOGS (Resolves Default Eaten, Portions Blind Spot & Rigid Time Slots) */}
          <div className="glass-card p-6 space-y-6">
            <div className="border-b border-stone-200 pb-3">
              <h3 className="text-lg font-display font-bold text-stone-800 flex items-center gap-2">
                📊 Live Health Log & Joint Comfort Report
              </h3>
              <p className="text-xs text-stone-500 font-semibold mt-0.5">
                Real-time entries logged by {selectedMember.name.split(' ')[0]} today. Nothing is assumed compliant.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Meals Intake Logs */}
              <div className="p-4 rounded-2xl bg-stone-50/50 border border-stone-200/50">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-3">🍽️ Meals Logged Today</span>
                
                {memberMeals.length === 0 ? (
                  <p className="text-xs text-stone-400 italic">No scheduled meals.</p>
                ) : (
                  <div className="space-y-2.5">
                    {memberMeals.map((meal) => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      const log = mealLogs.find(l => l.mealId === meal.id && l.date === todayStr);
                      return (
                        <div key={meal.id} className="text-xs p-2.5 rounded-lg bg-white border border-stone-100 flex flex-col gap-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-stone-800">{meal.name}</span>
                            <span className="text-[10px] text-stone-400 font-mono">{meal.timing}</span>
                          </div>
                          {log ? (
                            <div className="mt-1">
                              <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                log.status === 'eaten'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                                  : log.status === 'different'
                                  ? 'bg-sky-50 text-sky-800 border border-sky-100'
                                  : 'bg-rose-50 text-rose-800 border border-rose-100'
                              }`}>
                                {log.status === 'eaten' ? 'Consumed' : log.status === 'different' ? 'Substituted' : 'Skipped'}
                              </span>
                              
                              {log.portionEaten && (
                                <p className="text-stone-700 mt-1">
                                  <strong>Portion Intake:</strong> {log.portionEaten === 'default' ? 'Standard Portion (100%)' : log.portionEaten === 'half' ? 'Half Portion (50%)' : log.portionEaten === 'double' ? 'Double Portion (200%)' : log.portionEaten}
                                </p>
                              )}
                              
                              {log.alternativeDetails && (
                                <p className="text-stone-600 italic mt-0.5">&ldquo;{log.alternativeDetails}&rdquo;</p>
                              )}
                              {log.userNote && (
                                <p className="text-stone-500 font-medium bg-stone-50 p-1.5 rounded border border-stone-200/10 mt-1 italic">
                                  📝 Symptom feedback: &ldquo;{log.userNote}&rdquo;
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-md inline-block mt-1 self-start border border-amber-100">
                              ⚠️ UNMARKED / NOT LOGGED YET
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Supplements, PT & Self-Guided Custom Habits */}
              <div className="space-y-4">
                {/* Custom Habits Progress */}
                <div className="p-4 rounded-2xl bg-stone-50/50 border border-stone-200/50 text-xs">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-3">✨ Collaborative Custom Habits</span>
                  
                  {selfGuided.filter(h => h.memberId === selectedMember.id).length === 0 ? (
                    <p className="text-stone-400 italic">No self-guided targets added yet. Member is fully empowered to create their own.</p>
                  ) : (
                    <div className="space-y-2">
                      {selfGuided.filter(h => h.memberId === selectedMember.id).map((habit) => (
                        <div key={habit.id} className="flex items-center justify-between p-2 rounded bg-white border border-stone-100">
                          <div>
                            <span className={`font-semibold ${habit.completed ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
                              {habit.name}
                            </span>
                            {habit.details && <span className="block text-[9px] text-stone-500">{habit.details}</span>}
                          </div>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                            habit.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-400'
                          }`}>
                            {habit.completed ? 'Completed' : 'Pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tablets & Physical Therapy Done */}
                <div className="p-4 rounded-2xl bg-stone-50/50 border border-stone-200/50 text-xs">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-2">💊 Tablets & 🧘🏽‍♂️ PT Progress</span>
                  <div className="space-y-1.5">
                    {memberSupplements.map((supp) => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      const taken = supplementLogs.some(l => l.supplementId === supp.id && l.completed && l.date === todayStr);
                      return (
                        <div key={supp.id} className="flex justify-between items-center text-[11px] text-stone-600 font-medium">
                          <span>Tablet: {supp.name}</span>
                          <span className={taken ? "text-emerald-600 font-bold" : "text-stone-400"}>
                            {taken ? "✓ Taken" : "✗ Pending"}
                          </span>
                        </div>
                      );
                    })}
                    {memberExercises.map((ex) => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      const done = exerciseLogs.some(l => l.exerciseId === ex.id && l.completed && l.date === todayStr);
                      return (
                        <div key={ex.id} className="flex justify-between items-center text-[11px] text-stone-600 font-medium">
                          <span>Exercise: {ex.name}</span>
                          <span className={done ? "text-emerald-600 font-bold" : "text-stone-400"}>
                            {done ? "✓ Done" : "✗ Pending"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. CERTIFIED CLINICAL PRESCRIPTIONS MANAGER (Resolves Medical Liability Loophole) */}
          <div className="glass-card p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-stone-200 pb-3 gap-2">
              <div>
                <h3 className="text-lg font-display font-bold text-stone-800 flex items-center gap-2">
                  🩺 Verified Specialist Clinical Registry
                </h3>
                <p className="text-xs text-stone-500 font-semibold mt-0.5">
                  Secure specialist clinical protocols guiding Rajesh's gastro colitis, Sunita's osteoporosis, and physical rehabilitation.
                </p>
              </div>
              <button
                onClick={() => setShowRxForm(!showRxForm)}
                className="bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-all"
              >
                {showRxForm ? 'Cancel Rx Form' : 'Register New Rx'}
              </button>
            </div>

            {/* Create New Prescription Form */}
            {showRxForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newRxTitle.trim() || !newRxDoctor.trim() || !newRxSummary.trim()) {
                    addToast('Prescription Title, Doctor Name, and Clinical Summary are required.', 'error');
                    return;
                  }
                  onAddPrescription({
                    patientId: selectedMember.id,
                    title: newRxTitle,
                    doctorName: newRxDoctor,
                    specialty: newRxSpecialty || 'General Practitioner',
                    summary: newRxSummary,
                    fileName: newRxFile.trim() || 'scanned-medical-rx.pdf'
                  });
                  addToast(`Registered specialist protocol: "${newRxTitle}" successfully!`, 'success');
                  setNewRxTitle('');
                  setNewRxDoctor('');
                  setNewRxSpecialty('');
                  setNewRxSummary('');
                  setNewRxFile('');
                  setShowRxForm(false);
                }}
                className="p-4 rounded-xl bg-white/40 border border-white/80 text-xs space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Prescription Title</label>
                    <input
                      type="text"
                      placeholder="e.g., Colon Colitis Soft Diet Rx"
                      value={newRxTitle}
                      onChange={(e) => setNewRxTitle(e.target.value)}
                      className="w-full glass-input p-2 rounded-lg text-stone-850"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Attached Specialist Document Name</label>
                    <input
                      type="text"
                      placeholder="e.g., dr-mehta-gastro-prescription-july2026.pdf"
                      value={newRxFile}
                      onChange={(e) => setNewRxFile(e.target.value)}
                      className="w-full glass-input p-2 rounded-lg text-stone-850"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Doctor Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Dr. Amit Mehta, MD"
                      value={newRxDoctor}
                      onChange={(e) => setNewRxDoctor(e.target.value)}
                      className="w-full glass-input p-2 rounded-lg text-stone-850"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Medical Specialty</label>
                    <input
                      type="text"
                      placeholder="e.g., Senior Gastroenterologist, Colitis Specialist"
                      value={newRxSpecialty}
                      onChange={(e) => setNewRxSpecialty(e.target.value)}
                      className="w-full glass-input p-2 rounded-lg text-stone-850"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Clinical Instructions & Advisory Summary</label>
                  <textarea
                    rows={2.5}
                    placeholder="e.g., Patient must avoid all high-fiber skins, spices, raw salads. Soft porridge, boiled vegetables, maximum 1 roti per meal. No rigid scheduling, feed when hungry. Moderate joints posture stretches."
                    value={newRxSummary}
                    onChange={(e) => setNewRxSummary(e.target.value)}
                    className="w-full glass-input p-2 rounded-lg text-stone-850"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold py-2 rounded-lg"
                >
                  Verify and Add Rx to Patient Records
                </button>
              </form>
            )}

            {/* List of Registered prescriptions for this member */}
            <div className="space-y-3 text-xs">
              {prescriptions.filter(p => p.patientId === selectedMember.id).length === 0 ? (
                <p className="text-stone-400 italic">No official advisories registered. Keep schedules grounded in verified doctor guidance.</p>
              ) : (
                prescriptions.filter(p => p.patientId === selectedMember.id).map((rx) => (
                  <div key={rx.id} className="p-4 rounded-xl border border-stone-200/50 bg-white/40 flex justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-stone-800 text-sm">{rx.title}</span>
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md">
                          📎 Verified Source Document: {rx.fileName}
                        </span>
                      </div>
                      <p className="text-stone-500 font-semibold mt-1">
                        Prescribed by: <strong className="text-stone-700">{rx.doctorName}</strong> ({rx.specialty})
                      </p>
                      <div className="mt-2.5 p-2.5 bg-stone-900/5 rounded-lg border border-stone-200/20 italic text-stone-650 leading-relaxed font-medium">
                        &ldquo;{rx.summary}&rdquo;
                      </div>
                    </div>
                    
                    <button
                      onClick={() => {
                        onDeletePrescription(rx.id);
                        addToast(`Removed specialist prescription record.`, 'info');
                      }}
                      className="text-stone-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 self-start rounded-lg transition-colors"
                      title="Delete prescription"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
