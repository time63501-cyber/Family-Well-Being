/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'member';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  age: number;
  avatar: string;
  relationship: string;
  healthSummary: string;
  nutritionalNeeds: string;
  fitnessGoals: string;
  loginCode: string; // Simplifies mid-50s password-less/easy log-in
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  id: string;
  memberId: string; // Profiling the member it belongs to
  type: MealType;
  name: string;
  description: string;
  timing: string;
  portionSize?: string; // Scaffold for Phase 2
}

export interface Supplement {
  id: string;
  memberId: string;
  name: string;
  description: string;
  timing: string; // e.g., "After Breakfast", "Post-Lunch"
  isMandatory: boolean;
}

export interface Exercise {
  id: string;
  memberId: string;
  name: string;
  description: string;
  durationMinutes: number;
  timing: string; // e.g., "07:00 PM"
}

// "Default Eaten" Logic states:
// If no DailyMealLog exists, the default state is 'eaten'.
// It only creates a log if they toggle to 'skipped' or 'different'.
// "Default Eaten" Loophole Fix: Meals now require explicit confirmation (NOT defaulted to eaten).
// A meal can be unmarked, eaten (with portion logged), skipped, or different.
export type MealLogStatus = 'eaten' | 'skipped' | 'different';

export interface DailyMealLog {
  id: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  mealId: string;
  mealType: MealType;
  status: MealLogStatus;
  alternativeDetails?: string;
  portionEaten?: string; // Portions blind-spot fix
  userNote?: string; // Collaborative adjustment notes
}

// Supplements/tablets MUST be explicitly confirmed (NOT defaulted to eaten).
export interface DailySupplementLog {
  id: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  supplementId: string;
  completed: boolean;
  timeTaken?: string;
  userNote?: string;
}

// Fitness log (checked off with flexible schedules)
export interface DailyExerciseLog {
  id: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  exerciseId: string;
  completed: boolean;
  timeCompleted?: string;
  flexibleSlot?: 'morning' | 'afternoon' | 'evening' | 'anytime'; // Rigid slots fix
  userNote?: string; // Self-guided daily pains / modifications
}

// Doctor's Medical Advice Vault
export interface DoctorPrescription {
  id: string;
  date: string; // YYYY-MM-DD
  doctorName: string;
  specialty: string;
  patientId: string; // memberId
  title: string;
  fileName: string;
  summary: string;
  isOfficial: boolean;
}

// Self-Guided Wellness Habits (collaborative self-motivation)
export interface SelfGuidedItem {
  id: string;
  date: string;
  memberId: string;
  type: 'meal' | 'exercise' | 'supplement';
  name: string;
  details?: string;
  completed: boolean;
  portionSize?: string;
  timing?: string;
}

export interface ChangeRequest {
  id: string;
  date: string;
  memberId: string;
  memberName: string;
  type: 'meal' | 'exercise' | 'supplement';
  title: string;
  description: string;
  status: 'pending' | 'approved' | 'dismissed';
}

export interface AdminSetting {
  id: string;
  key: string;
  value: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'protein' | 'groceries' | 'supplements' | 'kitchen';
  currentQuantity: number;
  unit: string;
  minThreshold: number;
  notes?: string;
  lastUpdated?: string;
}
