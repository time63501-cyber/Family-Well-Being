/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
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
} from './types';
import { 
  FAMILY_PROFILES, 
  INITIAL_MEALS, 
  INITIAL_SUPPLEMENTS, 
  INITIAL_EXERCISES, 
  INITIAL_CHANGE_REQUESTS,
  INITIAL_PRESCRIPTIONS,
  INITIAL_SELF_GUIDED,
  INITIAL_INVENTORY
} from './data';
import { InventoryItem } from './types';
import { InventoryView } from './components/InventoryView';
import { LoginView } from './components/LoginView';
import { MemberView } from './components/MemberView';
import { AdminView } from './components/AdminView';
import { ToastContainer, ToastMessage } from './components/Toast';
import { Heart, Activity, ShieldCheck, Users, Sun, ShieldAlert, BookOpen, Package } from 'lucide-react';

const deduplicateProfiles = (rawProfiles: UserProfile[]): UserProfile[] => {
  const seenKeys = new Set<string>();
  const seenIds = new Set<string>();
  const result: UserProfile[] = [];

  for (const p of rawProfiles) {
    let cleanName = (p.name || '').trim();
    const normName = cleanName.toLowerCase();
    let fixedId = p.id;
    
    if (normName.includes('aarav') || normName.includes('arnav') || normName.includes('goutham') || normName.includes('son')) {
      cleanName = 'Goutham Sharma';
      fixedId = 'goutham-3';
    } else if (normName.includes('rajesh') || normName.includes('father')) {
      cleanName = 'Rajesh Sharma';
      fixedId = 'rajesh-1';
    } else if (normName.includes('sunita') || normName.includes('mother')) {
      cleanName = 'Sunita Sharma';
      fixedId = 'sunita-2';
    }

    const nameKey = cleanName.toLowerCase();
    if (!seenKeys.has(nameKey) && !seenIds.has(fixedId)) {
      seenKeys.add(nameKey);
      seenIds.add(fixedId);
      result.push({
        ...p,
        id: fixedId,
        name: cleanName,
        loginCode: '1990'
      });
    }
  }

  // Ensure default family members are present if missing
  for (const defaultMember of FAMILY_PROFILES) {
    const defaultKey = defaultMember.name.toLowerCase();
    if (!seenKeys.has(defaultKey) && !seenIds.has(defaultMember.id)) {
      seenKeys.add(defaultKey);
      seenIds.add(defaultMember.id);
      result.push({
        ...defaultMember,
        loginCode: '1990'
      });
    }
  }

  return result;
};

const SQL_SCHEMA_SCRIPT = `-- SQL script to initialize Niramaya Wellness database on Supabase:

CREATE TABLE IF NOT EXISTS family_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  age INTEGER NOT NULL,
  avatar TEXT,
  relationship TEXT,
  health_summary TEXT,
  nutritional_needs TEXT,
  fitness_goals TEXT,
  login_code TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  timing TEXT,
  portion_size TEXT
);

CREATE TABLE IF NOT EXISTS supplements (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  timing TEXT,
  is_mandatory BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL,
  timing TEXT
);

CREATE TABLE IF NOT EXISTS meal_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  member_id TEXT NOT NULL,
  meal_id TEXT NOT NULL,
  meal_type TEXT NOT NULL,
  status TEXT NOT NULL,
  alternative_details TEXT,
  portion_eaten TEXT,
  user_note TEXT
);

CREATE TABLE IF NOT EXISTS supplement_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  member_id TEXT NOT NULL,
  supplement_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  time_taken TEXT,
  user_note TEXT
);

CREATE TABLE IF NOT EXISTS exercise_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  member_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  time_completed TEXT,
  flexible_slot TEXT,
  user_note TEXT
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  specialty TEXT,
  patient_id TEXT NOT NULL,
  title TEXT NOT NULL,
  file_name TEXT,
  summary TEXT,
  is_official BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS self_guided (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  member_id TEXT NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  details TEXT,
  completed BOOLEAN NOT NULL DEFAULT false,
  portion_size TEXT,
  timing TEXT
);

CREATE TABLE IF NOT EXISTS change_requests (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  member_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
);`;

export default function App() {
  // 1. Core State Hooks (Loading with local storage resilience and Supabase synchronization)
  const [currentUser, setCurrentUser] = useState<{ role: 'admin' | 'member'; memberId?: string } | null>(() => {
    const saved = localStorage.getItem('niramaya_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [pendingAuthTarget, setPendingAuthTarget] = useState<{
    role: 'admin' | 'member';
    memberId?: string;
    name: string;
  } | null>(null);
  const [quickAccessPin, setQuickAccessPin] = useState('');

  const [profiles, setProfiles] = useState<UserProfile[]>(() => deduplicateProfiles(FAMILY_PROFILES));
  const [meals, setMeals] = useState<Meal[]>([]);
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [mealLogs, setMealLogs] = useState<DailyMealLog[]>([]);
  const [supplementLogs, setSupplementLogs] = useState<DailySupplementLog[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<DailyExerciseLog[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [prescriptions, setPrescriptions] = useState<DoctorPrescription[]>([]);
  const [selfGuided, setSelfGuided] = useState<SelfGuidedItem[]>([]);

  // Inventory state
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('niramaya_inventory');
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY;
  });

  const [activeMainView, setActiveMainView] = useState<'dashboard' | 'inventory'>('dashboard');

  useEffect(() => {
    localStorage.setItem('niramaya_inventory', JSON.stringify(inventory));
  }, [inventory]);

  const handleUpdateInventoryQuantity = (id: string, delta: number) => {
    setInventory(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, item.currentQuantity + delta);
        return {
          ...item,
          currentQuantity: newQty,
          lastUpdated: new Date().toISOString().split('T')[0]
        };
      }
      return item;
    }));
  };

  const handleUpdateInventoryItem = (updatedItem: InventoryItem) => {
    setInventory(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  const handleAddInventoryItem = (item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => {
    const newItem: InventoryItem = {
      ...item,
      id: `inv-${Date.now()}`,
      lastUpdated: new Date().toISOString().split('T')[0]
    };
    setInventory(prev => [newItem, ...prev]);
  };

  const handleDeleteInventoryItem = (id: string) => {
    setInventory(prev => prev.filter(item => item.id !== id));
  };

  const handleClearAllInventory = () => {
    setInventory([]);
    localStorage.setItem('niramaya_inventory', JSON.stringify([]));
  };

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Database status states
  const [supabaseStatus, setSupabaseStatus] = useState<{ configured: boolean; url: string; key: string }>({
    configured: false,
    url: 'not_set',
    key: 'not_set'
  });
  const [dbError, setDbError] = useState<{ error: string; message: string; code?: string } | null>(null);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(true);

  // 2. Load and Sync from Supabase Server API
  const loadDatabase = async () => {
    setIsDbLoading(true);
    setDbError(null);
    try {
      const statusRes = await fetch('/api/supabase-status');
      const statusData = await statusRes.json();
      setSupabaseStatus(statusData);

      if (!statusData.configured) {
        // Fallback gracefully to seed constants if user has not set up secrets yet
        setMeals(INITIAL_MEALS);
        setSupplements(INITIAL_SUPPLEMENTS);
        setExercises(INITIAL_EXERCISES);
        setChangeRequests(INITIAL_CHANGE_REQUESTS);
        setPrescriptions(INITIAL_PRESCRIPTIONS);
        setSelfGuided(INITIAL_SELF_GUIDED);
        setIsDbLoading(false);
        return;
      }

      const dataRes = await fetch('/api/data');
      if (!dataRes.ok) {
        const errJson = await dataRes.json();
        throw errJson;
      }

      const dbData = await dataRes.json();
      if (dbData.schemaUninitialized) {
        setDbError({
          error: 'schema_uninitialized',
          message: dbData.message,
          code: dbData.code
        });
        // Use fallback so UI works beautifully
        setMeals(INITIAL_MEALS);
        setSupplements(INITIAL_SUPPLEMENTS);
        setExercises(INITIAL_EXERCISES);
        setChangeRequests(INITIAL_CHANGE_REQUESTS);
        setPrescriptions(INITIAL_PRESCRIPTIONS);
        setSelfGuided(INITIAL_SELF_GUIDED);
        setIsDbLoading(false);
        return;
      }

      if (dbData.profiles && dbData.profiles.length > 0) {
        setProfiles(deduplicateProfiles(dbData.profiles));
      }
      setMeals(dbData.meals || []);
      setSupplements(dbData.supplements || []);
      setExercises(dbData.exercises || []);
      setMealLogs(dbData.mealLogs || []);
      setSupplementLogs(dbData.supplementLogs || []);
      setExerciseLogs(dbData.exerciseLogs || []);
      setChangeRequests(dbData.changeRequests || []);
      setPrescriptions(dbData.prescriptions || []);
      setSelfGuided(dbData.selfGuided || []);
    } catch (err: any) {
      console.error("Supabase load error:", err);
      setDbError({
        error: err.error || 'fetch_failed',
        message: err.message || 'Relation "meals" does not exist or database schema is uninitialized.',
        code: err.code
      });
      // Fallback variables so page doesn't crash
      setMeals(INITIAL_MEALS);
      setSupplements(INITIAL_SUPPLEMENTS);
      setExercises(INITIAL_EXERCISES);
    } finally {
      setIsDbLoading(false);
    }
  };

  useEffect(() => {
    loadDatabase();
  }, []);

  const handleSeedDatabase = async () => {
    try {
      addToast('Seeding database with pristine Indian medical & diet plans...', 'info');
      const res = await fetch('/api/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profiles: FAMILY_PROFILES,
          meals: INITIAL_MEALS,
          supplements: INITIAL_SUPPLEMENTS,
          exercises: INITIAL_EXERCISES,
          prescriptions: INITIAL_PRESCRIPTIONS,
          selfGuided: INITIAL_SELF_GUIDED,
          changeRequests: INITIAL_CHANGE_REQUESTS
        })
      });
      if (!res.ok) {
        throw new Error('Seed request failed');
      }
      addToast('Supabase successfully populated! Fetching latest records...', 'success');
      await loadDatabase();
    } catch (err: any) {
      addToast(`Seed failed: ${err.message || err}`, 'error');
    }
  };

  // Persist session user locally
  useEffect(() => {
    localStorage.setItem('niramaya_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  // Helper to dispatch beautiful custom toast messages
  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, text, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const today = new Date().toISOString().split('T')[0];

  // 4. Action Handlers for Members
  const handleToggleSupplement = async (supplementId: string) => {
    const existing = supplementLogs.find(
      (l) => l.supplementId === supplementId && l.date === today
    );
    const log: DailySupplementLog = existing
      ? { ...existing, completed: !existing.completed }
      : {
          id: `log-supp-${Math.random().toString(36).substring(2, 9)}`,
          date: today,
          memberId: currentUser?.memberId || '',
          supplementId,
          completed: true,
          timeTaken: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

    setSupplementLogs((prev) => {
      const idx = prev.findIndex((l) => l.supplementId === supplementId && l.date === today);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = log;
        return copy;
      } else {
        return [...prev, log];
      }
    });

    try {
      await fetch('/api/supplement-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleExercise = async (exerciseId: string) => {
    const existing = exerciseLogs.find(
      (l) => l.exerciseId === exerciseId && l.date === today
    );
    const log: DailyExerciseLog = existing
      ? { ...existing, completed: !existing.completed }
      : {
          id: `log-ex-${Math.random().toString(36).substring(2, 9)}`,
          date: today,
          memberId: currentUser?.memberId || '',
          exerciseId,
          completed: true,
          timeCompleted: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

    setExerciseLogs((prev) => {
      const idx = prev.findIndex((l) => l.exerciseId === exerciseId && l.date === today);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = log;
        return copy;
      } else {
        return [...prev, log];
      }
    });

    try {
      await fetch('/api/exercise-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateMealLog = async (
    mealId: string,
    status: MealLogStatus,
    alternativeDetails?: string,
    portionEaten?: string,
    userNote?: string
  ) => {
    const targetMeal = meals.find((m) => m.id === mealId);
    if (!targetMeal) return;

    const log: DailyMealLog = {
      id: `log-meal-${Math.random().toString(36).substring(2, 9)}`,
      date: today,
      memberId: currentUser?.memberId || '',
      mealId,
      mealType: targetMeal.type,
      status,
      alternativeDetails,
      portionEaten,
      userNote,
    };

    setMealLogs((prev) => {
      const filtered = prev.filter((l) => !(l.mealId === mealId && l.date === today));
      return [...filtered, log];
    });

    try {
      await fetch('/api/meal-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(log),
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Self-Guided habits action handlers
  const handleToggleSelfGuided = async (id: string) => {
    const target = selfGuided.find((item) => item.id === id);
    if (!target) return;

    const nextCompleted = !target.completed;
    setSelfGuided((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: nextCompleted } : item))
    );

    try {
      await fetch(`/api/self-guided/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: nextCompleted }),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSelfGuided = async (item: Omit<SelfGuidedItem, 'id' | 'date' | 'completed'>) => {
    const newItem: SelfGuidedItem = {
      ...item,
      id: `self-${Math.random().toString(36).substring(2, 9)}`,
      date: today,
      completed: false,
    };
    setSelfGuided((prev) => [...prev, newItem]);

    try {
      await fetch('/api/self-guided', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSelfGuided = async (id: string) => {
    setSelfGuided((prev) => prev.filter((item) => item.id !== id));

    try {
      await fetch(`/api/self-guided/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Medical Advice Vault action handlers
  const handleAddPrescription = async (rx: Omit<DoctorPrescription, 'id' | 'date'>) => {
    const newRx: DoctorPrescription = {
      ...rx,
      id: `rx-${Math.random().toString(36).substring(2, 9)}`,
      date: today,
    };
    setPrescriptions((prev) => [newRx, ...prev]);

    try {
      await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRx),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePrescription = async (id: string) => {
    setPrescriptions((prev) => prev.filter((r) => r.id !== id));

    try {
      await fetch(`/api/prescriptions/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitChangeRequest = async (
    type: 'meal' | 'exercise' | 'supplement',
    title: string,
    description: string
  ) => {
    const memberObj = profiles.find((p) => p.id === currentUser?.memberId);
    const newReq: ChangeRequest = {
      id: `req-${Math.random().toString(36).substring(2, 9)}`,
      date: today,
      memberId: currentUser?.memberId || '',
      memberName: memberObj?.name || 'Family Member',
      type,
      title,
      description,
      status: 'pending',
    };
    setChangeRequests((prev) => [newReq, ...prev]);

    try {
      await fetch('/api/change-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReq),
      });
    } catch (err) {
      console.error(err);
    }
  };

  // 5. Action Handlers for Admins
  const handleAddMeal = async (meal: Omit<Meal, 'id'>) => {
    const newMeal: Meal = {
      ...meal,
      id: `meal-${Math.random().toString(36).substring(2, 9)}`,
    };
    setMeals((prev) => [...prev, newMeal]);

    try {
      await fetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMeal),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMeal = async (id: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== id));

    try {
      await fetch(`/api/meals/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSupplement = async (supp: Omit<Supplement, 'id'>) => {
    const newSupp: Supplement = {
      ...supp,
      id: `supp-${Math.random().toString(36).substring(2, 9)}`,
    };
    setSupplements((prev) => [...prev, newSupp]);

    try {
      await fetch('/api/supplements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSupp),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSupplement = async (id: string) => {
    setSupplements((prev) => prev.filter((s) => s.id !== id));

    try {
      await fetch(`/api/supplements/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddExercise = async (ex: Omit<Exercise, 'id'>) => {
    const newEx: Exercise = {
      ...ex,
      id: `ex-${Math.random().toString(36).substring(2, 9)}`,
    };
    setExercises((prev) => [...prev, newEx]);

    try {
      await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEx),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteExercise = async (id: string) => {
    setExercises((prev) => prev.filter((e) => e.id !== id));

    try {
      await fetch(`/api/exercises/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveRequest = async (id: string, status: 'approved' | 'dismissed') => {
    setChangeRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status } : req))
    );

    try {
      await fetch(`/api/change-requests/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleReplaceMemberPlan = async (
    memberId: string,
    newMeals: Omit<Meal, 'id' | 'memberId'>[],
    newSupplements: Omit<Supplement, 'id' | 'memberId'>[],
    newExercises: Omit<Exercise, 'id' | 'memberId'>[]
  ) => {
    const finalMeals = newMeals.map((m) => ({
      ...m,
      id: `meal-${Math.random().toString(36).substring(2, 9)}`,
      memberId,
    }));
    const finalSupplements = newSupplements.map((s) => ({
      ...s,
      id: `supp-${Math.random().toString(36).substring(2, 9)}`,
      memberId,
    }));
    const finalExercises = newExercises.map((e) => ({
      ...e,
      id: `ex-${Math.random().toString(36).substring(2, 9)}`,
      memberId,
    }));

    setMeals((prev) => prev.filter((m) => m.memberId !== memberId).concat(finalMeals));
    setSupplements((prev) => prev.filter((s) => s.memberId !== memberId).concat(finalSupplements));
    setExercises((prev) => prev.filter((e) => e.memberId !== memberId).concat(finalExercises));

    try {
      const res = await fetch('/api/replace-member-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId,
          newMeals: finalMeals,
          newSupplements: finalSupplements,
          newExercises: finalExercises,
        }),
      });
      if (!res.ok) throw new Error();
      addToast('Successfully replaced and saved member plan to Supabase.', 'success');
    } catch (err) {
      addToast('Failed to save updated plan to Supabase.', 'error');
    }
  };

  const activeMember = profiles.find((p) => p.id === currentUser?.memberId);

  return (
    <div className="min-h-screen flex flex-col relative">
      
      {/* SOFT PASTEL MESH BACKGROUND GRADIENTS */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-15%] w-[65%] h-[60%] rounded-full bg-blue-100/50 blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[-15%] w-[75%] h-[65%] rounded-full bg-orange-100/40 blur-[140px]" />
        <div className="absolute top-[30%] right-[-10%] w-[45%] h-[45%] rounded-full bg-pink-100/35 blur-[120px]" />
        <div className="absolute bottom-[20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-50/40 blur-[130px]" />
      </div>
      
      {/* GLOBAL HIGH-CONTRAST ACCESSIBLE TOP HEADER */}
      <header className="sticky top-0 z-30 glass-header py-4 px-6 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-50/80 text-amber-700 flex items-center justify-center border border-amber-200/40">
              <Heart className="w-5.5 h-5.5 fill-amber-500/15 text-amber-600" />
            </div>
            <div>
              <span className="text-stone-800 font-display font-extrabold text-lg tracking-tight block">
                Niramaya Wellness
              </span>
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-widest block">
                Family Care Suite
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {currentUser && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/60 text-stone-700 text-xs font-bold border border-white/80 backdrop-blur-xs">
                {currentUser.role === 'admin' ? (
                  <>🛡️ Master Admin</>
                ) : (
                  <>{activeMember?.avatar} {activeMember?.name.split(' ')[0]}</>
                )}
              </span>
            )}
            
            <div className="text-right text-xs font-mono text-stone-400">
              {today}
            </div>
          </div>
        </div>
      </header>

      {/* CONNECTION AND SYNC STATUS FLOATING BAR */}
      <div className="max-w-7xl mx-auto w-full px-6 pt-4">
        {isDbLoading ? (
          <div className="flex items-center gap-2 text-stone-500 text-xs font-medium animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
            Synchronizing live database stream from Supabase...
          </div>
        ) : !supabaseStatus.configured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4.5 backdrop-blur-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex gap-3">
              <span className="text-2xl">⚡</span>
              <div>
                <h4 className="text-stone-800 font-bold text-sm tracking-tight flex items-center gap-1.5">
                  Offline Development Mode <span className="px-1.5 py-0.5 bg-stone-800 text-[10px] text-white rounded-md font-mono uppercase font-bold tracking-wider">Default</span>
                </h4>
                <p className="text-xs text-stone-600 mt-1 max-w-2xl leading-relaxed">
                  Provide your <code className="bg-stone-100 px-1 py-0.5 rounded-sm font-mono text-amber-800">SUPABASE_URL</code> and <code className="bg-stone-100 px-1 py-0.5 rounded-sm font-mono text-amber-800">SUPABASE_ANON_KEY</code> in the <strong>Secrets Settings</strong> of your AI Studio interface to instantly unlock real-time database storage.
                </p>
              </div>
            </div>
          </div>
        ) : dbError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 backdrop-blur-xs flex flex-col gap-4">
            <div className="flex gap-3">
              <span className="text-2xl text-rose-500">⚠️</span>
              <div>
                <h4 className="text-stone-900 font-extrabold text-sm tracking-tight">
                  Supabase Credentials Detected, But Database Schema is Missing
                </h4>
                <p className="text-xs text-stone-700 mt-1 max-w-2xl leading-relaxed font-semibold">
                  Error Code: <code className="bg-rose-100 px-1 py-0.5 rounded-md font-mono text-rose-800 text-[11px]">{dbError.code || '42P01'}</code> — The requested database tables do not exist in your Supabase schema yet.
                </p>
                <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                  Please copy and execute the following SQL script in your <strong>Supabase SQL Editor</strong>, then click <strong>Seed Pristine Data</strong> to initialize:
                </p>
              </div>
            </div>

            {/* SQL SCRIPT EXPOSURE PANEL */}
            <div className="relative">
              <textarea
                readOnly
                value={SQL_SCHEMA_SCRIPT}
                className="w-full h-32 p-3 font-mono text-[10px] text-stone-700 bg-stone-900/5 rounded-xl border border-stone-200 resize-y focus:outline-hidden"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(SQL_SCHEMA_SCRIPT);
                  addToast('SQL schema copied to clipboard!', 'success');
                }}
                className="absolute right-3.5 bottom-3.5 px-3 py-1.5 bg-stone-800 text-white font-bold rounded-lg text-[10px] hover:bg-stone-700 transition-all shadow-xs"
              >
                📋 Copy SQL
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleSeedDatabase}
                className="px-4 py-2 bg-emerald-600 text-white font-extrabold rounded-xl text-xs hover:bg-emerald-500 transition-all shadow-xs flex items-center gap-1.5"
              >
                🌱 Seed Pristine Data
              </button>
              <button
                onClick={loadDatabase}
                className="px-4 py-2 bg-white text-stone-800 border border-stone-200 font-bold rounded-xl text-xs hover:bg-stone-50 transition-all"
              >
                🔄 Retry Connection
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/30 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] text-emerald-800 font-extrabold uppercase tracking-wider">
                Connected to Supabase
              </span>
              <span className="hidden md:inline text-xs text-emerald-600/80 font-medium">
                • Store & Fetch operations active on live PostgreSQL clusters
              </span>
            </div>

            <button
              onClick={handleSeedDatabase}
              className="px-2.5 py-1 text-[10px] bg-emerald-800/10 hover:bg-emerald-800/20 text-emerald-800 font-bold rounded-lg transition-all border border-emerald-800/25"
            >
              🌱 Refresh Seed Data
            </button>
          </div>
        )}
      </div>

      {/* APP SUITE VIEW SWITCHER (Dashboard vs Pantry Inventory) */}
      {currentUser && (
        <div className="max-w-7xl mx-auto w-full px-6 pt-4 flex items-center justify-between gap-2">
          <div className="flex bg-stone-900/10 backdrop-blur-md p-1 rounded-2xl border border-white/40 shadow-xs">
            <button
              onClick={() => setActiveMainView('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                activeMainView === 'dashboard'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-amber-600" />
              <span>Health Plan & Routine</span>
            </button>
            <button
              onClick={() => setActiveMainView('inventory')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all relative ${
                activeMainView === 'inventory'
                  ? 'bg-amber-850 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-amber-400" />
              <span>Pantry Inventory & WhatsApp Refill</span>
              {inventory.some(i => i.currentQuantity <= i.minThreshold) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping absolute -top-0.5 -right-0.5" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* CORE DISPLAY ROUTER */}
      <main className="flex-1 pb-24">
        {!currentUser ? (
          <LoginView 
            profiles={profiles} 
            onLogin={(role, memberId) => setCurrentUser({ role, memberId })} 
            addToast={addToast}
          />
        ) : activeMainView === 'inventory' ? (
          <div className="max-w-7xl mx-auto px-6 py-6">
            <InventoryView 
              items={inventory}
              inventory={inventory}
              onUpdateItem={handleUpdateInventoryItem}
              onUpdateQuantity={handleUpdateInventoryQuantity}
              onAddItem={handleAddInventoryItem}
              onDeleteItem={handleDeleteInventoryItem}
              onClearAllInventory={handleClearAllInventory}
              onSync={loadDatabase}
              addToast={addToast}
            />
          </div>
        ) : currentUser.role === 'admin' ? (
          <AdminView
            profiles={profiles}
            meals={meals}
            supplements={supplements}
            exercises={exercises}
            changeRequests={changeRequests}
            prescriptions={prescriptions}
            mealLogs={mealLogs}
            supplementLogs={supplementLogs}
            exerciseLogs={exerciseLogs}
            selfGuided={selfGuided}
            onAddMeal={handleAddMeal}
            onDeleteMeal={handleDeleteMeal}
            onAddSupplement={handleAddSupplement}
            onDeleteSupplement={handleDeleteSupplement}
            onAddExercise={handleAddExercise}
            onDeleteExercise={handleDeleteExercise}
            onResolveRequest={handleResolveRequest}
            onReplaceMemberPlan={handleReplaceMemberPlan}
            onAddPrescription={handleAddPrescription}
            onDeletePrescription={handleDeletePrescription}
            addToast={addToast}
            onLogout={() => setCurrentUser(null)}
          />
        ) : (
          activeMember && (
            <MemberView
              member={activeMember}
              meals={meals}
              supplements={supplements}
              exercises={exercises}
              mealLogs={mealLogs}
              supplementLogs={supplementLogs}
              exerciseLogs={exerciseLogs}
              changeRequests={changeRequests}
              prescriptions={prescriptions}
              selfGuided={selfGuided}
              onToggleSupplement={handleToggleSupplement}
              onToggleExercise={handleToggleExercise}
              onUpdateMealLog={handleUpdateMealLog}
              onSubmitChangeRequest={handleSubmitChangeRequest}
              onToggleSelfGuided={handleToggleSelfGuided}
              onCreateSelfGuided={handleCreateSelfGuided}
              onDeleteSelfGuided={handleDeleteSelfGuided}
              addToast={addToast}
              onLogout={() => setCurrentUser(null)}
            />
          )
        )}
      </main>

      {/* DEMO CONTROLS FLOATING BAR - ESSENTIAL FOR FAST ASSESSMENT AND INTERACTIVE REVIEWS */}
      <div className="fixed bottom-0 left-0 right-0 bg-stone-900 text-white/90 border-t border-stone-800 p-4 z-40 shadow-xl backdrop-blur-sm">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 bg-amber-500/20 text-amber-400 rounded-md font-bold text-[10px]">PREVIEW TOOLS</span>
            <span className="text-stone-300 font-medium leading-relaxed">
              Fast role switching to inspect individual configurations:
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setPendingAuthTarget({ role: 'admin', name: 'Master Admin' });
                setQuickAccessPin('');
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                currentUser?.role === 'admin'
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              🛡️ Admin
            </button>
            {profiles.map((p, idx) => {
              const isActive = currentUser?.role === 'member' && currentUser?.memberId === p.id;
              return (
                <button
                  key={`bottom-profile-${p.id || idx}`}
                  onClick={() => {
                    setPendingAuthTarget({ role: 'member', memberId: p.id, name: p.name });
                    setQuickAccessPin('');
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1 ${
                    isActive
                      ? 'bg-white text-stone-950 shadow-xs font-bold'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  <span>{p.avatar}</span>
                  <span>{p.name.split(' ')[0]}</span>
                </button>
              );
            })}
            <button
              onClick={() => {
                setCurrentUser(null);
                addToast('Logged out of session.', 'info');
              }}
              className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 rounded-lg font-semibold transition-all border border-rose-900/40"
            >
              🚪 Reset
            </button>
          </div>
        </div>
      </div>

      {/* QUICK ACCESS PIN VERIFICATION MODAL */}
      {pendingAuthTarget && (
        <div className="fixed inset-0 bg-stone-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-stone-200">
            <div className="text-center mb-5">
              <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto mb-3 font-bold text-xl">
                🔐
              </div>
              <h3 className="text-lg font-bold text-stone-800">
                Security Passcode
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Enter password to access <strong>{pendingAuthTarget.name}</strong>
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quickAccessPin.trim() === '1990') {
                  setCurrentUser({
                    role: pendingAuthTarget.role,
                    memberId: pendingAuthTarget.memberId
                  });
                  addToast(`Logged in as ${pendingAuthTarget.name}`, 'success');
                  setPendingAuthTarget(null);
                  setQuickAccessPin('');
                } else {
                  addToast('Incorrect password. Password is 1990 for all.', 'error');
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1 text-center">
                  Enter Password (1990)
                </label>
                <input
                  type="password"
                  autoFocus
                  maxLength={4}
                  value={quickAccessPin}
                  onChange={(e) => setQuickAccessPin(e.target.value)}
                  placeholder="1990"
                  className="w-full text-center font-mono text-xl py-3 px-4 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-500 bg-stone-50 text-stone-800 tracking-widest"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingAuthTarget(null);
                    setQuickAccessPin('');
                  }}
                  className="flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-xl text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition-all shadow-xs"
                >
                  Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST SYSTEM */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
