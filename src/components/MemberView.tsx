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
  DailyMealLog, 
  DailySupplementLog, 
  DailyExerciseLog, 
  ChangeRequest,
  MealLogStatus,
  DoctorPrescription,
  SelfGuidedItem
} from '../types';
import { 
  CheckCircle, 
  AlertCircle, 
  HelpCircle, 
  ChevronRight, 
  Clock, 
  Send, 
  Flame, 
  Smile, 
  Heart, 
  Activity, 
  FileText,
  Calendar,
  X,
  Sparkles,
  Info,
  ShieldCheck,
  Plus,
  Trash2,
  Lock,
  ArrowRight,
  Utensils,
  Dumbbell
} from 'lucide-react';

interface MemberViewProps {
  member: UserProfile;
  meals: Meal[];
  supplements: Supplement[];
  exercises: Exercise[];
  mealLogs: DailyMealLog[];
  supplementLogs: DailySupplementLog[];
  exerciseLogs: DailyExerciseLog[];
  changeRequests: ChangeRequest[];
  prescriptions: DoctorPrescription[];
  selfGuided: SelfGuidedItem[];
  onToggleSupplement: (supplementId: string) => void;
  onToggleExercise: (exerciseId: string) => void;
  onUpdateMealLog: (mealId: string, status: MealLogStatus, alternativeDetails?: string, portionEaten?: string, userNote?: string) => void;
  onSubmitChangeRequest: (type: 'meal' | 'exercise' | 'supplement', title: string, desc: string) => void;
  onToggleSelfGuided: (id: string) => void;
  onCreateSelfGuided: (item: Omit<SelfGuidedItem, 'id' | 'date' | 'completed'>) => void;
  onDeleteSelfGuided: (id: string) => void;
  addToast: (text: string, type: 'success' | 'error' | 'info') => void;
  onLogout: () => void;
}

export const MemberView: React.FC<MemberViewProps> = ({
  member,
  meals,
  supplements,
  exercises,
  mealLogs,
  supplementLogs,
  exerciseLogs,
  changeRequests,
  prescriptions,
  selfGuided,
  onToggleSupplement,
  onToggleExercise,
  onUpdateMealLog,
  onSubmitChangeRequest,
  onToggleSelfGuided,
  onCreateSelfGuided,
  onDeleteSelfGuided,
  addToast,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState<'nutrition' | 'fitness' | 'stats' | 'request'>('nutrition');
  
  // States for 'Eat something else' modal
  const [selectedMealForAlt, setSelectedMealForAlt] = useState<Meal | null>(null);
  const [alternativeText, setAlternativeText] = useState('');

  // States for explicit "Ate It" portion and notes modal (Fixes portions blind-spot)
  const [selectedMealForEaten, setSelectedMealForEaten] = useState<Meal | null>(null);
  const [portionOption, setPortionOption] = useState<'default' | 'half' | 'double' | 'custom'>('default');
  const [customPortionText, setCustomPortionText] = useState('');
  const [mealUserNote, setMealUserNote] = useState('');
  
  // State for change request form
  const [reqType, setReqType] = useState<'meal' | 'exercise' | 'supplement'>('meal');
  const [reqTitle, setReqTitle] = useState('');
  const [reqDescription, setReqDescription] = useState('');

  // States for adding self-guided habits (Fixes dictator admin hierarchy)
  const [showSelfGuidedForm, setShowSelfGuidedForm] = useState(false);
  const [selfGuidedName, setSelfGuidedName] = useState('');
  const [selfGuidedType, setSelfGuidedType] = useState<'meal' | 'exercise' | 'supplement'>('meal');
  const [selfGuidedDetails, setSelfGuidedDetails] = useState('');
  const [selfGuidedTiming, setSelfGuidedTiming] = useState('');
  const [selfGuidedPortion, setSelfGuidedPortion] = useState('');

  const today = new Date().toISOString().split('T')[0];

  // Filter items assigned to this member
  const memberMeals = meals.filter(m => m.memberId === member.id);
  const memberSupplements = supplements.filter(s => s.memberId === member.id);
  const memberExercises = exercises.filter(e => e.memberId === member.id);
  const memberRequests = changeRequests.filter(r => r.memberId === member.id);

  // "Default Eaten" Loophole Fix: Default state is 'unmarked' until explicitly confirmed.
  const getMealStatus = (mealId: string): { 
    status: MealLogStatus | 'unmarked'; 
    alternativeText?: string;
    portionEaten?: string;
    userNote?: string;
  } => {
    const log = mealLogs.find(l => l.mealId === mealId && l.date === today);
    if (log) {
      return { 
        status: log.status, 
        alternativeText: log.alternativeDetails,
        portionEaten: log.portionEaten,
        userNote: log.userNote
      };
    }
    return { status: 'unmarked' };
  };

  // Helper for tablet checklist
  const isSupplementTaken = (suppId: string): boolean => {
    const log = supplementLogs.find(l => l.supplementId === suppId && l.date === today);
    return log ? log.completed : false;
  };

  // Helper for exercises checklist
  const isExerciseCompleted = (exId: string): boolean => {
    const log = exerciseLogs.find(l => l.exerciseId === exId && l.date === today);
    return log ? log.completed : false;
  };

  // Filter self-guided items for this member for today
  const memberSelfGuided = selfGuided.filter(item => item.memberId === member.id && item.date === today);
  const nutritionSelfGuided = memberSelfGuided.filter(item => item.type === 'meal' || item.type === 'supplement');
  const fitnessSelfGuided = memberSelfGuided.filter(item => item.type === 'exercise');

  // Calculate stats including self-guided collaborative habits
  const totalPrescribedCount = memberMeals.length + memberSupplements.length + memberExercises.length;
  const totalSelfGuidedCount = memberSelfGuided.length;
  const totalItemsCount = totalPrescribedCount + totalSelfGuidedCount;
  
  const completedMealsCount = memberMeals.filter(m => {
    const status = getMealStatus(m.id).status;
    return status === 'eaten' || status === 'different';
  }).length;
  
  const completedSuppsCount = memberSupplements.filter(s => isSupplementTaken(s.id)).length;
  const completedExCount = memberExercises.filter(e => isExerciseCompleted(e.id)).length;
  const completedSelfGuidedCount = memberSelfGuided.filter(h => h.completed).length;
  
  const totalCompletedCount = completedMealsCount + completedSuppsCount + completedExCount + completedSelfGuidedCount;

  const complianceRate = Math.round(
    (totalCompletedCount / (totalItemsCount || 1)) * 100
  );

  // Helper to calculate historical compliance percentage for a specific date
  const getComplianceForDate = (dateStr: string): number => {
    const daySelf = selfGuided.filter(s => s.memberId === member.id && s.date === dateStr);
    const dayTotalCount = memberMeals.length + memberSupplements.length + memberExercises.length + daySelf.length;
    if (dayTotalCount === 0) return 0;

    const eatenMeals = memberMeals.filter(m => {
      const log = mealLogs.find(l => l.mealId === m.id && l.date === dateStr);
      return log && (log.status === 'eaten' || log.status === 'different');
    }).length;

    const takenSupps = memberSupplements.filter(s => {
      const log = supplementLogs.find(l => l.supplementId === s.id && l.date === dateStr);
      return log && log.completed;
    }).length;

    const doneExs = memberExercises.filter(e => {
      const log = exerciseLogs.find(l => l.exerciseId === e.id && l.date === dateStr);
      return log && log.completed;
    }).length;

    const doneSelf = daySelf.filter(s => s.completed).length;

    const completed = eatenMeals + takenSupps + doneExs + doneSelf;
    return Math.round((completed / dayTotalCount) * 100);
  };

  // Past 5 Days dynamic dataset
  const past5DaysData = Array.from({ length: 5 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (4 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const score = dateStr === today ? complianceRate : getComplianceForDate(dateStr);
    return { day: dayName, val: score, dateStr };
  });

  // Calculate past 7 days average
  const past7DaysScores = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    return dateStr === today ? complianceRate : getComplianceForDate(dateStr);
  });
  const weeklyAverage = Math.round(
    past7DaysScores.reduce((acc, curr) => acc + curr, 0) / 7
  );

  // Calculate active streak
  let activeStreak = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const score = dateStr === today ? complianceRate : getComplianceForDate(dateStr);
    if (score > 0) {
      activeStreak++;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim() || !reqDescription.trim()) {
      addToast('Please fill in both fields.', 'error');
      return;
    }
    onSubmitChangeRequest(reqType, reqTitle, reqDescription);
    addToast('Your request has been sent to the Admin.', 'success');
    setReqTitle('');
    setReqDescription('');
    setActiveTab(reqType === 'exercise' ? 'fitness' : 'nutrition');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Member Header Profile */}
      <div className="glass-card p-6 md:p-8 mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-5xl md:text-6xl p-3 bg-white/40 backdrop-blur-xs rounded-2xl block border border-white/60 shadow-xs">
              {member.avatar}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50/70 px-2.5 py-0.5 rounded-full border border-amber-100/30">
                  {member.relationship}
                </span>
                <span className="text-xs text-stone-500 font-semibold">Age {member.age}</span>
              </div>
              <h1 className="text-2xl font-display font-extrabold text-stone-800 tracking-tight mt-1">
                {member.name}
              </h1>
              <p className="text-xs text-stone-600 mt-0.5 max-w-lg">
                <strong>Focus:</strong> {member.healthSummary}
              </p>
            </div>
          </div>
          
          <button
            onClick={onLogout}
            className="text-stone-500 hover:text-stone-800 font-bold text-xs bg-white/40 hover:bg-white/70 border border-white/60 px-4 py-2 rounded-xl transition-all self-end sm:self-center touch-target shadow-2xs"
          >
            Switch Profile
          </button>
        </div>

        {/* Nutritional & Fitness Focus Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/30">
          <div className="p-4 rounded-2xl bg-amber-50/45 border border-amber-200/30 backdrop-blur-xs">
            <span className="text-xs font-bold text-amber-850 tracking-wider uppercase block mb-1">Dietary Rulebook</span>
            <p className="text-stone-700 text-sm leading-relaxed">{member.nutritionalNeeds}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/25 border border-white/45 backdrop-blur-xs">
            <span className="text-xs font-bold text-stone-600 tracking-wider uppercase block mb-1">Physical Therapy Goals</span>
            <p className="text-stone-700 text-sm leading-relaxed">{member.fitnessGoals}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-stone-900/5 backdrop-blur-xs p-1 rounded-2xl mb-6 border border-white/40">
        <button
          onClick={() => {
            setActiveTab('nutrition');
            setSelfGuidedType('meal');
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-bold rounded-xl transition-all touch-target ${
            activeTab === 'nutrition'
              ? 'bg-white/80 text-stone-900 shadow-xs border border-white/60'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Utensils className="w-4 h-4" /> My Nutrition
        </button>
        <button
          onClick={() => {
            setActiveTab('fitness');
            setSelfGuidedType('exercise');
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-bold rounded-xl transition-all touch-target ${
            activeTab === 'fitness'
              ? 'bg-white/80 text-stone-900 shadow-xs border border-white/60'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Dumbbell className="w-4 h-4" /> My Fitness
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-bold rounded-xl transition-all touch-target ${
            activeTab === 'stats'
              ? 'bg-white/80 text-stone-900 shadow-xs border border-white/60'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Activity className="w-4 h-4" /> My Progress
        </button>
        <button
          onClick={() => setActiveTab('request')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-bold rounded-xl transition-all touch-target ${
            activeTab === 'request'
              ? 'bg-white/80 text-stone-900 shadow-xs border border-white/60'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <FileText className="w-4 h-4" /> Ask Admin
        </button>
      </div>

      {/* Active Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'nutrition' && (
          <motion.div
            key="nutrition"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-8"
          >
            {/* MEDICAL ADVISORY VAULT (Resolves Medical Liability Loophole) */}
            <section className="glass-card p-6 border-l-4 border-amber-500/70">
              <div className="flex items-start justify-between border-b border-stone-200/50 pb-3 mb-4">
                <div>
                  <h2 className="text-md font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                    🛡️ Official Doctor & Physio Advisory
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    Schedules below are facilitated by Admin but strictly prescribed by certified medical specialists.
                  </p>
                </div>
                <span className="bg-amber-100 text-amber-800 text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-full border border-amber-200/50">
                  Verified Rx
                </span>
              </div>

              {prescriptions.filter(p => p.patientId === member.id).length === 0 ? (
                <p className="text-xs text-stone-400 italic">No official specialist PDF uploaded yet. Consult your physician.</p>
              ) : (
                <div className="space-y-3">
                  {prescriptions.filter(p => p.patientId === member.id).map((rx) => (
                    <div key={rx.id} className="p-4 rounded-xl bg-white/40 border border-white/80 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                        <div>
                          <span className="font-extrabold text-stone-800 text-sm block">{rx.title}</span>
                          <span className="text-stone-500 font-semibold">{rx.doctorName} • <span className="italic">{rx.specialty}</span></span>
                        </div>
                        <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md self-start sm:self-center">
                          📎 {rx.fileName}
                        </span>
                      </div>
                      <div className="p-3 bg-stone-900/5 rounded-lg border border-stone-200/20 leading-relaxed text-stone-700 font-medium italic">
                        &ldquo;{rx.summary}&rdquo;
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* COLLABORATIVE & SELF-GUIDED HABITS (Resolves Authoritarian Admin Loophole) */}
            <section className="glass-card p-6 bg-emerald-50/5 border-l-4 border-emerald-500/50">
              <div className="flex items-center justify-between border-b border-stone-200/50 pb-3 mb-4">
                <div>
                  <h2 className="text-lg font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                    ✨ My Nutrition Habits & Custom Targets
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    Add and manage your own diet and hydration goals. Your routine, your control.
                  </p>
                </div>
                <button
                  onClick={() => setShowSelfGuidedForm(!showSelfGuidedForm)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-650 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                >
                  {showSelfGuidedForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {showSelfGuidedForm ? 'Close' : 'Add Habit'}
                </button>
              </div>

              {/* Add Custom Habit Form */}
              <AnimatePresence>
                {showSelfGuidedForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden mb-4 p-4 rounded-xl bg-white/50 border border-white/80 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Habit Name</label>
                        <input
                          type="text"
                          value={selfGuidedName}
                          onChange={(e) => setSelfGuidedName(e.target.value)}
                          placeholder="e.g., Drink 3L Alkaline Water"
                          className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Type</label>
                        <select
                          value={selfGuidedType === 'exercise' ? 'meal' : selfGuidedType}
                          onChange={(e) => setSelfGuidedType(e.target.value as any)}
                          className="w-full bg-white border border-stone-200 p-2 rounded-lg text-xs text-stone-800 focus:outline-hidden"
                        >
                          <option value="meal">Meal / Nutrition Goal</option>
                          <option value="supplement">Optional Supplement / Snack</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Details (Optional)</label>
                        <input
                          type="text"
                          value={selfGuidedDetails}
                          onChange={(e) => setSelfGuidedDetails(e.target.value)}
                          placeholder="e.g., Study breaks stretch or high protein"
                          className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Timing (Optional)</label>
                          <input
                            type="text"
                            value={selfGuidedTiming}
                            onChange={(e) => setSelfGuidedTiming(e.target.value)}
                            placeholder="e.g., 03:00 PM"
                            className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Portion (Optional)</label>
                          <input
                            type="text"
                            value={selfGuidedPortion}
                            onChange={(e) => setSelfGuidedPortion(e.target.value)}
                            placeholder="e.g., 1 scoop / bowl"
                            className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                          />
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selfGuidedName.trim()) {
                          addToast('Please enter a habit name.', 'error');
                          return;
                        }
                        const finalType = selfGuidedType === 'exercise' ? 'meal' : selfGuidedType;
                        onCreateSelfGuided({
                          memberId: member.id,
                          type: finalType,
                          name: selfGuidedName,
                          details: selfGuidedDetails || undefined,
                          timing: selfGuidedTiming || undefined,
                          portionSize: selfGuidedPortion || undefined,
                        });
                        addToast(`Successfully added personal nutrition habit: "${selfGuidedName}"!`, 'success');
                        setSelfGuidedName('');
                        setSelfGuidedDetails('');
                        setSelfGuidedTiming('');
                        setSelfGuidedPortion('');
                        setShowSelfGuidedForm(false);
                      }}
                      className="w-full bg-stone-900 text-white text-xs py-2 rounded-lg font-bold hover:bg-stone-800 transition-all shadow-xs"
                    >
                      Save Personal Habit
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {nutritionSelfGuided.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-400 italic">
                  No personal nutrition habits set for today. Use the button above to add custom targets!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {nutritionSelfGuided.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border flex items-start justify-between gap-3 transition-all ${
                        item.completed
                          ? 'bg-emerald-50/35 border-emerald-200/50'
                          : 'bg-white/20 border-white/40 hover:bg-white/30'
                      }`}
                    >
                      <button
                        onClick={() => {
                          onToggleSelfGuided(item.id);
                          addToast(item.completed ? `Unmarked custom habit.` : `Completed custom habit: "${item.name}"!`, 'success');
                        }}
                        className="flex items-start gap-2.5 flex-1 text-left"
                      >
                        <div className="mt-0.5">
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                            item.completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-stone-300 bg-white'
                          }`}>
                            {item.completed && <CheckCircle className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>
                        <div>
                          <span className={`text-xs font-bold leading-tight block ${item.completed ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
                            {item.name}
                          </span>
                          {item.details && (
                            <span className="text-[10px] text-stone-500 font-medium block mt-0.5">{item.details}</span>
                          )}
                          <div className="flex gap-2 mt-1 flex-wrap">
                            {item.timing && <span className="text-[9px] bg-stone-100 text-stone-500 font-mono px-1.5 py-0.5 rounded">⏱️ {item.timing}</span>}
                            {item.portionSize && <span className="text-[9px] bg-amber-50 text-amber-800 font-mono px-1.5 py-0.5 rounded">⚖️ {item.portionSize}</span>}
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          onDeleteSelfGuided(item.id);
                          addToast('Removed self-guided habit.', 'info');
                        }}
                        className="text-stone-400 hover:text-stone-600 p-1 self-center rounded-lg hover:bg-stone-100"
                        title="Delete habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* PRESCRIBED COMFORT DIET FEED (Resolves Default Eaten Loophole & Portions Blind Spot) */}
            <section className="glass-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-200/50 pb-4 mb-5 gap-2">
                <div>
                  <h2 className="text-lg font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                    🍽️ Prescribed Meal Logs
                  </h2>
                  <p className="text-xs text-stone-500 font-semibold mt-0.5">
                    Nothing is default. Actively click to log your meal portion size and optional feedback.
                  </p>
                </div>
                <div className="bg-amber-50 text-amber-800 text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 border border-amber-200/50 shrink-0 self-start sm:self-center">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>{completedMealsCount} / {memberMeals.length} Meals Logged</span>
                </div>
              </div>

              <div className="space-y-4">
                {memberMeals.map((meal) => {
                  const { status, alternativeText, portionEaten, userNote } = getMealStatus(meal.id);
                  return (
                    <div
                      key={meal.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        status === 'unmarked'
                          ? 'border-dashed border-stone-300 bg-stone-50/30'
                          : status === 'eaten'
                          ? 'border-emerald-200/50 bg-emerald-50/10 hover:bg-emerald-50/15'
                          : status === 'different'
                          ? 'border-sky-200/50 bg-sky-50/10 hover:bg-sky-50/15'
                          : 'border-rose-200/50 bg-rose-50/10'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">
                              {meal.type}
                            </span>
                            <span className="text-xs font-semibold text-stone-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {meal.timing}
                            </span>
                            {status === 'unmarked' && (
                              <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md">
                                LOGGING REQUIRED
                              </span>
                            )}
                          </div>
                          
                          <h3 className="text-base font-bold text-stone-800 mt-2 leading-snug">
                            {meal.name}
                          </h3>
                          <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                            {meal.description}
                          </p>
                          <div className="text-[11px] font-semibold text-stone-500 mt-2 bg-stone-100 px-2 py-1 rounded-md inline-block">
                            Assigned Portion: {meal.portionSize || '1 standard plate'}
                          </div>

                          {/* Render explicitly logged outputs */}
                          {status === 'eaten' && (
                            <div className="mt-3 p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/30 text-xs">
                              <div className="font-bold text-emerald-800 flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> Confirm Eaten Log:
                              </div>
                              <p className="text-stone-700 mt-1">
                                <strong>Portion Intake:</strong> {portionEaten === 'default' ? 'Standard Portion (100%)' : portionEaten === 'half' ? 'Half Portion (50%)' : portionEaten === 'double' ? 'Double Portion (200%)' : `Custom (${portionEaten})`}
                              </p>
                              {userNote && <p className="text-stone-600 mt-1 italic">&ldquo;{userNote}&rdquo;</p>}
                            </div>
                          )}

                          {status === 'different' && (
                            <div className="mt-3 p-3 rounded-xl bg-sky-50/50 border border-sky-200/30 text-xs">
                              <div className="font-bold text-sky-800 flex items-center gap-1">
                                <Info className="w-3.5 h-3.5" /> Ate Something Else:
                              </div>
                              <p className="text-sky-900 mt-1 font-medium italic">&ldquo;{alternativeText}&rdquo;</p>
                              {portionEaten && <p className="text-stone-700 mt-1"><strong>Portion Intake:</strong> {portionEaten}</p>}
                            </div>
                          )}

                          {status === 'skipped' && (
                            <div className="mt-3 p-3 rounded-xl bg-rose-50/50 border border-rose-200/30 text-xs text-rose-800 font-bold flex items-center gap-1.5">
                              <AlertCircle className="w-4 h-4 text-rose-600" /> Did NOT eat this meal today.
                            </div>
                          )}
                        </div>

                        {/* Interactive Trigger Buttons */}
                        <div className="flex flex-wrap gap-1.5 shrink-0 self-end md:self-start">
                          {status === 'unmarked' ? (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedMealForEaten(meal);
                                  setPortionOption('default');
                                  setCustomPortionText('');
                                  setMealUserNote('');
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1 touch-target"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Ate It
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedMealForAlt(meal);
                                  setAlternativeText('');
                                }}
                                className="bg-white hover:bg-stone-50 text-stone-600 border border-stone-200 px-3 py-2 rounded-xl text-xs font-bold transition-colors touch-target"
                              >
                                Ate Something Else
                              </button>
                              <button
                                onClick={() => {
                                  onUpdateMealLog(meal.id, 'skipped');
                                  addToast(`Logged breakfast/lunch skip. Keep hydrating!`, 'info');
                                }}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-3 py-2 rounded-xl text-xs font-bold transition-all touch-target"
                              >
                                Did NOT Eat
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => {
                                onUpdateMealLog(meal.id, 'eaten'); // triggers standard default, but users can re-confirm
                                addToast(`Log reset. Feel free to re-enter!`, 'info');
                                // Reset states and open the logger
                                setSelectedMealForEaten(meal);
                                setPortionOption('default');
                                setCustomPortionText('');
                                setMealUserNote('');
                              }}
                              className="bg-stone-900 hover:bg-stone-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                            >
                              ✏️ Change Log
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 2. SUPPLEMENTS / TABLETS (MUST BE EXPLICITLY CHECKED OFF - NOT DEFAULT!) */}
            <section className="glass-card p-6">
              <div className="border-b border-white/40 pb-4 mb-5">
                <h2 className="text-lg font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                  💊 Prescribed Supplements & Tablets
                </h2>
                <p className="text-xs text-stone-500 font-semibold mt-0.5">
                  Mandatory intakes prescribed by medical records. Must check off manually when taken.
                </p>
              </div>

              {memberSupplements.length === 0 ? (
                <div className="p-6 text-center text-stone-400 text-sm">
                  No tablets configured for today. Healthy day!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 mt-5">
                  {memberSupplements.map((supp) => {
                    const checked = isSupplementTaken(supp.id);
                    return (
                      <button
                        key={supp.id}
                        type="button"
                        onClick={() => {
                          onToggleSupplement(supp.id);
                          addToast(
                            checked ? `Removed supplement check.` : `Excellent! Took ${supp.name}.`,
                            checked ? 'info' : 'success'
                          );
                        }}
                        className={`p-5 rounded-2xl border text-left flex items-start gap-4 transition-all touch-target ${
                          checked
                            ? 'bg-emerald-50/40 border-emerald-200/50 backdrop-blur-xs'
                            : 'bg-white/20 border-white/40 hover:bg-white/40 hover:border-white/60'
                        }`}
                      >
                        <div className="mt-1">
                          <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                            checked
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-stone-300 bg-white'
                          }`}>
                            {checked && <CheckCircle className="w-4 h-4 stroke-[3]" />}
                          </div>
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className={`text-base font-semibold tracking-tight transition-colors ${
                              checked ? 'text-stone-400 line-through' : 'text-stone-800'
                            }`}>
                              {supp.name}
                            </h3>
                            {supp.isMandatory && (
                              <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-100/50">
                                MANDATORY
                              </span>
                            )}
                          </div>
                          <p className={`text-sm mt-1 ${checked ? 'text-stone-400' : 'text-stone-500'}`}>
                            {supp.description}
                          </p>
                          <span className={`text-xs font-semibold inline-flex items-center gap-1 mt-2.5 px-2.5 py-0.5 rounded-md ${
                            checked ? 'bg-stone-100 text-stone-400' : 'bg-stone-100 text-stone-600'
                          }`}>
                            <Clock className="w-3.5 h-3.5" /> Timing: {supp.timing}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </motion.div>
        )}

        {activeTab === 'fitness' && (
          <motion.div
            key="fitness"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-8"
          >
            {/* MEDICAL ADVISORY VAULT (Resolves Medical Liability Loophole) */}
            <section className="glass-card p-6 border-l-4 border-amber-500/70">
              <div className="flex items-start justify-between border-b border-stone-200/50 pb-3 mb-4">
                <div>
                  <h2 className="text-md font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                    🛡️ Official Doctor & Physio Advisory
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    Schedules below are facilitated by Admin but strictly prescribed by certified medical specialists.
                  </p>
                </div>
                <span className="bg-amber-100 text-amber-800 text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-full border border-amber-200/50">
                  Verified Rx
                </span>
              </div>

              {prescriptions.filter(p => p.patientId === member.id).length === 0 ? (
                <p className="text-xs text-stone-400 italic">No official specialist PDF uploaded yet. Consult your physician.</p>
              ) : (
                <div className="space-y-3">
                  {prescriptions.filter(p => p.patientId === member.id).map((rx) => (
                    <div key={rx.id} className="p-4 rounded-xl bg-white/40 border border-white/80 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                        <div>
                          <span className="font-extrabold text-stone-800 text-sm block">{rx.title}</span>
                          <span className="text-stone-500 font-semibold">{rx.doctorName} • <span className="italic">{rx.specialty}</span></span>
                        </div>
                        <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md self-start sm:self-center">
                          📎 {rx.fileName}
                        </span>
                      </div>
                      <div className="p-3 bg-stone-900/5 rounded-lg border border-stone-200/20 leading-relaxed text-stone-700 font-medium italic">
                        &ldquo;{rx.summary}&rdquo;
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* COLLABORATIVE & SELF-GUIDED HABITS - FITNESS */}
            <section className="glass-card p-6 bg-emerald-50/5 border-l-4 border-emerald-500/50">
              <div className="flex items-center justify-between border-b border-stone-200/50 pb-3 mb-4">
                <div>
                  <h2 className="text-lg font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                    ✨ My Fitness Habits & Custom Targets
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    Add and manage your own fitness/stretch goals. Your routine, your control.
                  </p>
                </div>
                <button
                  onClick={() => setShowSelfGuidedForm(!showSelfGuidedForm)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-650 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                >
                  {showSelfGuidedForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {showSelfGuidedForm ? 'Close' : 'Add Habit'}
                </button>
              </div>

              {/* Add Custom Habit Form */}
              <AnimatePresence>
                {showSelfGuidedForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden mb-4 p-4 rounded-xl bg-white/50 border border-white/80 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Exercise Habit Name</label>
                        <input
                          type="text"
                          value={selfGuidedName}
                          onChange={(e) => setSelfGuidedName(e.target.value)}
                          placeholder="e.g., Evening joint mobility"
                          className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Details / Target (Optional)</label>
                        <input
                          type="text"
                          value={selfGuidedDetails}
                          onChange={(e) => setSelfGuidedDetails(e.target.value)}
                          placeholder="e.g., Target lower spine/shoulders"
                          className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Timing (Optional)</label>
                          <input
                            type="text"
                            value={selfGuidedTiming}
                            onChange={(e) => setSelfGuidedTiming(e.target.value)}
                            placeholder="e.g., 07:00 PM"
                            className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Duration (Optional)</label>
                          <input
                            type="text"
                            value={selfGuidedPortion}
                            onChange={(e) => setSelfGuidedPortion(e.target.value)}
                            placeholder="e.g., 15 mins"
                            className="w-full glass-input p-2 rounded-lg text-xs text-stone-800"
                          />
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selfGuidedName.trim()) {
                          addToast('Please enter a habit name.', 'error');
                          return;
                        }
                        onCreateSelfGuided({
                          memberId: member.id,
                          type: 'exercise',
                          name: selfGuidedName,
                          details: selfGuidedDetails || undefined,
                          timing: selfGuidedTiming || undefined,
                          portionSize: selfGuidedPortion || undefined,
                        });
                        addToast(`Successfully added personal exercise habit: "${selfGuidedName}"!`, 'success');
                        setSelfGuidedName('');
                        setSelfGuidedDetails('');
                        setSelfGuidedTiming('');
                        setSelfGuidedPortion('');
                        setShowSelfGuidedForm(false);
                      }}
                      className="w-full bg-stone-900 text-white text-xs py-2 rounded-lg font-bold hover:bg-stone-800 transition-all shadow-xs"
                    >
                      Save Exercise Habit
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {fitnessSelfGuided.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-400 italic">
                  No personal exercise habits set for today. Use the button above to add custom targets!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fitnessSelfGuided.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border flex items-start justify-between gap-3 transition-all ${
                        item.completed
                          ? 'bg-emerald-50/35 border-emerald-200/50'
                          : 'bg-white/20 border-white/40 hover:bg-white/30'
                      }`}
                    >
                      <button
                        onClick={() => {
                          onToggleSelfGuided(item.id);
                          addToast(item.completed ? `Unmarked custom habit.` : `Completed custom habit: "${item.name}"!`, 'success');
                        }}
                        className="flex items-start gap-2.5 flex-1 text-left"
                      >
                        <div className="mt-0.5">
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                            item.completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-stone-300 bg-white'
                          }`}>
                            {item.completed && <CheckCircle className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>
                        <div>
                          <span className={`text-xs font-bold leading-tight block ${item.completed ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
                            {item.name}
                          </span>
                          {item.details && (
                            <span className="text-[10px] text-stone-500 font-medium block mt-0.5">{item.details}</span>
                          )}
                          <div className="flex gap-2 mt-1 flex-wrap">
                            {item.timing && <span className="text-[9px] bg-stone-100 text-stone-500 font-mono px-1.5 py-0.5 rounded">⏱️ {item.timing}</span>}
                            {item.portionSize && <span className="text-[9px] bg-amber-50 text-amber-800 font-mono px-1.5 py-0.5 rounded">⏱️ {item.portionSize}</span>}
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          onDeleteSelfGuided(item.id);
                          addToast('Removed self-guided habit.', 'info');
                        }}
                        className="text-stone-400 hover:text-stone-600 p-1 self-center rounded-lg hover:bg-stone-100"
                        title="Delete habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 3. FITNESS & EXERCISE CLINIC (FLEXIBLE TIMING LOGS - Resolves Rigid Time Slots Loophole) */}
            <section className="glass-card p-6">
              <div className="border-b border-white/40 pb-4 mb-5">
                <h2 className="text-lg font-display font-bold text-stone-800 tracking-tight flex items-center gap-2">
                  🧘🏽‍♂️ Prescribed Physical Therapy & Yoga
                </h2>
                <p className="text-xs text-stone-500 font-semibold mt-0.5">
                  Based on your bone & muscular health records. No rigid clocks. Complete at your own pace anytime today.
                </p>
              </div>

              {memberExercises.length === 0 ? (
                <div className="p-6 text-center text-stone-400 text-sm">
                  Rest day! No specific joint exercises scheduled today.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 mt-5">
                  {memberExercises.map((ex) => {
                    const completed = isExerciseCompleted(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          onToggleExercise(ex.id);
                          addToast(
                            completed ? `Removed exercise log.` : `Splendid! Logged "${ex.name}" as completed!`,
                            completed ? 'info' : 'success'
                          );
                        }}
                        className={`p-5 rounded-2xl border text-left flex items-start gap-4 transition-all touch-target ${
                          completed
                            ? 'bg-amber-50/45 border-amber-200'
                            : 'bg-white/20 border-white/40 hover:bg-white/40 hover:border-white/60'
                        }`}
                      >
                        <div className="mt-1">
                          <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                            completed
                              ? 'border-amber-600 bg-amber-600 text-white'
                              : 'border-stone-300 bg-white'
                          }`}>
                            {completed && <CheckCircle className="w-4 h-4 stroke-[3]" />}
                          </div>
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className={`text-base font-semibold tracking-tight transition-colors ${
                              completed ? 'text-stone-400 line-through' : 'text-stone-800'
                            }`}>
                              {ex.name}
                            </h3>
                          </div>
                          <p className={`text-sm mt-1 ${completed ? 'text-stone-400' : 'text-stone-500'}`}>
                            {ex.description}
                          </p>
                          <div className="flex items-center gap-3 mt-3 flex-wrap">
                            <span className={`text-xs font-semibold inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                              completed ? 'bg-stone-100 text-stone-400' : 'bg-stone-100 text-stone-600'
                            }`}>
                              ⏱️ {ex.durationMinutes} Mins
                            </span>
                            <span className={`text-xs font-semibold inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${
                              completed ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'
                            }`}>
                              🟢 Flexible Schedule Guideline ({ex.timing})
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </motion.div>
        )}

        {/* STATS VIEW */}
        {activeTab === 'stats' && (
          <motion.div
            key="stats"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            <div className="glass-card p-6">
              <h2 className="text-lg font-display font-bold text-stone-800 mb-1">My Wellness Compliance Dashboard</h2>
              <p className="text-xs text-stone-500 font-semibold">Review your physical therapy and nutrition streak details.</p>

              {/* Bento grid stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="p-5 rounded-2xl bg-white/20 border border-white/50 backdrop-blur-xs text-center shadow-2xs">
                  <span className="text-3xl block">🔥</span>
                  <span className="text-2xl font-display font-extrabold block text-stone-800 mt-1">{activeStreak} {activeStreak === 1 ? 'Day' : 'Days'}</span>
                  <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block mt-0.5">Active Streak</span>
                </div>
                
                <div className="p-5 rounded-2xl bg-amber-50/30 border border-amber-200/30 backdrop-blur-xs text-center shadow-2xs">
                  <span className="text-3xl block">🎯</span>
                  <span className="text-2xl font-display font-extrabold block text-amber-900 mt-1">{complianceRate}%</span>
                  <span className="text-[10px] font-bold text-amber-850 uppercase tracking-wider block mt-0.5">Today's Score</span>
                </div>

                <div className="p-5 rounded-2xl bg-white/20 border border-white/50 backdrop-blur-xs text-center shadow-2xs">
                  <span className="text-3xl block">📈</span>
                  <span className="text-2xl font-display font-extrabold block text-stone-800 mt-1">{weeklyAverage}%</span>
                  <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block mt-0.5">Weekly Average</span>
                </div>
              </div>

              {/* Detail charts with high readability */}
              <div className="mt-8 border-t border-stone-100 pt-6">
                <h3 className="text-sm font-semibold text-stone-700 mb-4">Daily Intake Compliance (Past 5 Days)</h3>
                <div className="flex justify-between items-end h-32 gap-3 max-w-sm mx-auto px-4">
                  {past5DaysData.map((d, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <div className="text-[10px] font-bold text-stone-500">{d.val}%</div>
                      <div 
                        className="w-full bg-amber-500 rounded-lg transition-all duration-500" 
                        style={{ height: `${Math.max(d.val, 4)}%`, opacity: d.val === 0 ? 0.25 : 1 }}
                      />
                      <div className="text-xs text-stone-400 font-medium">{d.day}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* CHANGE REQUEST TAB */}
        {activeTab === 'request' && (
          <motion.div
            key="request"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            <div className="glass-card p-6 md:p-8">
              <div className="mb-6 border-b border-white/40 pb-4">
                <h2 className="text-lg font-display font-bold text-stone-800 tracking-tight">
                  Request an Adjustment from Admin
                </h2>
                <p className="text-xs text-stone-500 font-semibold mt-0.5">
                  Are joint exercises feeling too stiff? Or do you need a different food comfort level? Ping the admin directly.
                </p>
              </div>

              <form onSubmit={handleSubmitRequest} className="space-y-5">
                <div>
                  <label htmlFor="req-type" className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">
                    What does this request concern?
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'meal', label: 'Diet / Meal' },
                      { id: 'exercise', label: 'Exercise' },
                      { id: 'supplement', label: 'Tablet' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setReqType(t.id as any)}
                        className={`py-3 px-2 rounded-xl text-xs font-semibold border text-center transition-all touch-target ${
                          reqType === t.id
                            ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                            : 'bg-stone-50 border-stone-100 text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="req-title" className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                    Short Title
                  </label>
                  <input
                    id="req-title"
                    type="text"
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    placeholder="e.g., Soften the Lauki or switch exercises"
                    className="w-full glass-input rounded-xl p-3 text-stone-800 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="req-desc" className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                    Explain Your Pain point or comfort request
                  </label>
                  <textarea
                    id="req-desc"
                    rows={4}
                    value={reqDescription}
                    onChange={(e) => setReqDescription(e.target.value)}
                    placeholder="Provide full details so Admin (Family Head) can easily reconfigure it from the master console..."
                    className="w-full glass-input rounded-xl p-3 text-stone-800 text-sm leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-stone-900 hover:bg-stone-800 text-white font-medium py-3 px-4 rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 touch-target"
                >
                  <Send className="w-4 h-4" /> Send Request to Admin
                </button>
              </form>
            </div>

            {/* Past Requests History */}
            {memberRequests.length > 0 && (
              <div className="glass-card p-6">
                <h3 className="text-sm font-bold text-stone-700 mb-4">Request Log Status</h3>
                <div className="space-y-3">
                  {memberRequests.map((req) => (
                    <div key={req.id} className="p-4 rounded-xl border border-white/50 bg-white/20 backdrop-blur-xs flex justify-between items-start gap-4">
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 uppercase">{req.type}</span>
                        <h4 className="text-sm font-bold text-stone-800 mt-1">{req.title}</h4>
                        <p className="text-xs text-stone-600 mt-1">{req.description}</p>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ${
                        req.status === 'approved' 
                          ? 'bg-emerald-50/70 text-emerald-800 border border-emerald-100/30' 
                          : req.status === 'pending'
                          ? 'bg-amber-50/70 text-amber-800 border border-amber-100/30'
                          : 'bg-white/40 text-stone-600 border border-white/60'
                      }`}>
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL - Portion Logging & Symptoms Confirmation (Resolves Portions Blind Spot & Collaboration) */}
      <AnimatePresence>
        {selectedMealForEaten && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMealForEaten(null)}
              className="absolute inset-0 bg-black"
            />
            
            {/* Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative glass-card max-w-md w-full p-6 shadow-2xl z-10"
            >
              <button
                onClick={() => setSelectedMealForEaten(null)}
                className="absolute right-4 top-4 text-stone-500 hover:text-stone-800 p-1.5 rounded-lg touch-target flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-display font-bold text-stone-800 pr-8">
                Confirm Meal & Portions
              </h3>
              <p className="text-xs text-stone-500 font-medium mt-1">
                Portion size details are critical to ensure we track actual metabolic intake correctly.
              </p>

              <div className="mt-4 p-3 bg-amber-50/50 rounded-xl border border-amber-200/30 text-xs">
                <span className="font-extrabold text-amber-900 block">Assigned Dish:</span>
                <span className="text-stone-850 font-semibold mt-0.5 block">{selectedMealForEaten.name}</span>
                <span className="text-stone-500 font-medium block mt-1">Target Portion: {selectedMealForEaten.portionSize || '1 standard plate'}</span>
              </div>

              {/* Portion Selector Grid */}
              <div className="mt-5 space-y-3">
                <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                  How much did you consume?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'default', label: 'Standard', desc: '100% of assigned' },
                    { id: 'half', label: 'Half', desc: '50% (Slight appetite)' },
                    { id: 'double', label: 'Double', desc: '200% (High hunger)' },
                    { id: 'custom', label: 'Custom', desc: 'Log exact items' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPortionOption(opt.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        portionOption === opt.id
                          ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                          : 'bg-stone-55 border-stone-100 text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      <span className="text-xs font-bold block">{opt.label}</span>
                      <span className={`text-[9px] block ${portionOption === opt.id ? 'text-stone-300' : 'text-stone-400'}`}>
                        {opt.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom portion field */}
              {portionOption === 'custom' && (
                <div className="mt-3">
                  <label htmlFor="custom-portion-input" className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                    Enter Exact Portions / Items
                  </label>
                  <input
                    id="custom-portion-input"
                    type="text"
                    value={customPortionText}
                    onChange={(e) => setCustomPortionText(e.target.value)}
                    placeholder="e.g., 2 Rotis + 1 small cup curd"
                    className="w-full glass-input text-xs p-2.5 rounded-lg"
                  />
                </div>
              )}

              {/* User note / Symptom Feedback */}
              <div className="mt-4">
                <label htmlFor="meal-feedback-input" className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                  Daily Symptom Feedback & Notes (Optional)
                </label>
                <input
                  id="meal-feedback-input"
                  type="text"
                  value={mealUserNote}
                  onChange={(e) => setMealUserNote(e.target.value)}
                  placeholder="e.g., Slightly spicy, felt bloated, or left early"
                  className="w-full glass-input text-xs p-2.5 rounded-lg"
                />
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setSelectedMealForEaten(null)}
                  className="flex-1 py-2.5 text-stone-600 border border-stone-200 hover:bg-stone-50 rounded-xl font-bold text-xs transition-colors touch-target"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (portionOption === 'custom' && !customPortionText.trim()) {
                      addToast('Please enter your custom portion details.', 'error');
                      return;
                    }
                    const finalPortion = portionOption === 'custom' ? customPortionText : portionOption;
                    onUpdateMealLog(
                      selectedMealForEaten.id,
                      'eaten',
                      undefined,
                      finalPortion,
                      mealUserNote.trim() || undefined
                    );
                    addToast(`Meal logged successfully! Portion: ${portionOption}.`, 'success');
                    setSelectedMealForEaten(null);
                  }}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition-all shadow-xs touch-target"
                >
                  Confirm Meal Intake
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL - Alternative details for "I ate something else" */}
      <AnimatePresence>
        {selectedMealForAlt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMealForAlt(null)}
              className="absolute inset-0 bg-black"
            />
            
            {/* Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative glass-card max-w-md w-full p-6 md:p-8 shadow-2xl z-10"
            >
              <button
                onClick={() => setSelectedMealForAlt(null)}
                className="absolute right-4 top-4 text-stone-500 hover:text-stone-800 p-1.5 rounded-lg touch-target flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-display font-bold text-stone-800 pr-8">
                What did you eat instead?
              </h3>
              <p className="text-xs text-stone-500 font-semibold mt-1">
                Help the Admin log accurate dietary stats by sharing today's alternative meal details.
              </p>

              <div className="mt-4 p-3 bg-white/20 rounded-xl border border-white/50 backdrop-blur-xs">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Assigned Meal:</span>
                <span className="text-sm font-semibold text-stone-700 mt-1 block">{selectedMealForAlt.name}</span>
              </div>

              <div className="mt-5">
                <label htmlFor="alt-details" className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                  Alternative food eaten
                </label>
                <input
                  id="alt-details"
                  type="text"
                  value={alternativeText}
                  onChange={(e) => setAlternativeText(e.target.value)}
                  placeholder="e.g., Simple soft oats with milk instead"
                  className="w-full glass-input rounded-xl p-3 text-stone-800 text-sm"
                />
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setSelectedMealForAlt(null)}
                  className="flex-1 py-3 text-stone-600 border border-white/60 hover:bg-white/40 rounded-xl font-bold text-xs transition-colors touch-target"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (!alternativeText.trim()) {
                      addToast('Please input what you ate.', 'error');
                      return;
                    }
                    onUpdateMealLog(selectedMealForAlt.id, 'different', alternativeText, 'Alternative eaten');
                    addToast('Alternative meal intake logged successfully.', 'success');
                    setSelectedMealForAlt(null);
                  }}
                  className="flex-1 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-bold text-xs transition-all shadow-xs touch-target"
                >
                  Submit Alternative
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
