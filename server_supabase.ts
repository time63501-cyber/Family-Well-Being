import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { 
  UserProfile, 
  Meal, 
  Supplement, 
  Exercise, 
  DailyMealLog, 
  DailySupplementLog, 
  DailyExerciseLog, 
  DoctorPrescription, 
  SelfGuidedItem, 
  ChangeRequest 
} from './src/types';
import { FAMILY_PROFILES } from './src/data';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = () => {
  return supabaseUrl.trim() !== '' && supabaseKey.trim() !== '';
};

// Lazy initialize Supabase client
let supabaseInstance: any = null;
export const getSupabaseClient = () => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false
      }
    });
  }
  return supabaseInstance;
};

// Generic safe fetch with double-fallback for DB columns
async function safeQuery(tableName: string) {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not configured.');
  }
  const { data, error } = await client.from(tableName).select('*');
  if (error) {
    console.warn(`Supabase read warning on table [${tableName}]:`, error.message);
    throw error;
  }
  return data || [];
}

// Maps for DB UUID to Frontend IDs & vice-versa
const dbToFrontendIdMap: Record<string, string> = {
  'da70680a-9cb8-48b4-8459-0a9693994e41': 'rajesh-1',
  '2b6b0638-7fdf-44dc-b79f-6821b0ee56d1': 'sunita-2',
  '3c8d1973-21aa-425b-a621-397fe6b5421c': 'aarav-3'
};

const frontendToDbIdMap: Record<string, string> = {
  'rajesh-1': 'da70680a-9cb8-48b4-8459-0a9693994e41',
  'sunita-2': '2b6b0638-7fdf-44dc-b79f-6821b0ee56d1',
  'aarav-3': '3c8d1973-21aa-425b-a621-397fe6b5421c'
};

// Deterministic String to UUID Mapping to satisfy UUID checks on primary keys in Postgres
const stringToUuidMap: Record<string, string> = {};
const uuidToStringMap: Record<string, string> = {};

export function getUuidForString(str: string): string {
  if (!str) return '00000000-0000-0000-0000-000000000000';
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(str)) return str;

  if (stringToUuidMap[str]) {
    return stringToUuidMap[str];
  }

  // Generate deterministic UUID
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  const uuid = `e0000000-0000-4000-8000-${hex.slice(0, 8).padEnd(12, '0')}`;
  
  stringToUuidMap[str] = uuid;
  uuidToStringMap[uuid] = str;
  return uuid;
}

export function getStringForUuid(uuid: string): string {
  return uuidToStringMap[uuid] || uuid;
}

export function getFrontendUserId(dbUserId: string): string {
  if (!dbUserId) return '';
  return dbToFrontendIdMap[dbUserId] || dbUserId;
}

export function getDbUserId(frontendUserId: string): string {
  if (!frontendUserId) return '';
  return frontendToDbIdMap[frontendUserId] || frontendUserId;
}

// Map database row to Profile
export function mapProfile(p: any): UserProfile {
  let id = p.id;
  let name = p.name || '';
  const nameLower = name.toLowerCase();
  
  // Dynamic name-based discovery for profile mappings
  if (nameLower.includes('son') || nameLower.includes('aarav') || nameLower.includes('arnav') || nameLower.includes('goutham')) {
    id = 'goutham-3';
    name = 'Goutham Sharma';
  } else if (nameLower.includes('father') || nameLower.includes('rajesh')) {
    id = 'rajesh-1';
    name = 'Rajesh Sharma';
  } else if (nameLower.includes('mother') || nameLower.includes('sunita')) {
    id = 'sunita-2';
    name = 'Sunita Sharma';
  }

  // Record mappings
  dbToFrontendIdMap[p.id] = id;
  frontendToDbIdMap[id] = p.id;

  let age = 54;
  if (nameLower.includes('son') || nameLower.includes('aarav') || nameLower.includes('arnav') || nameLower.includes('goutham')) age = 21;
  let avatar = '👤';
  if (nameLower.includes('son') || nameLower.includes('aarav') || nameLower.includes('arnav') || nameLower.includes('goutham')) avatar = '👨🏽‍💻';
  if (nameLower.includes('father') || nameLower.includes('rajesh')) avatar = '👨🏽‍💼';
  if (nameLower.includes('mother') || nameLower.includes('sunita')) avatar = '👩🏽‍🍳';

  let relationship = '';
  if (nameLower.includes('son') || nameLower.includes('aarav') || nameLower.includes('arnav') || nameLower.includes('goutham')) relationship = 'Son (CA Student)';
  if (nameLower.includes('father') || nameLower.includes('rajesh')) relationship = 'Father';
  if (nameLower.includes('mother') || nameLower.includes('sunita')) relationship = 'Mother';

  let healthSummary = '';
  let nutritionalNeeds = '';
  let fitnessGoals = '';
  let loginCode = '1234';

  try {
    const parsed = JSON.parse(p.medical_context || '{}');
    if (parsed.healthSummary || parsed.nutritionalNeeds) {
      age = parsed.age || age;
      avatar = parsed.avatar || avatar;
      relationship = parsed.relationship || relationship;
      healthSummary = parsed.healthSummary || healthSummary;
      nutritionalNeeds = parsed.nutritionalNeeds || nutritionalNeeds;
      fitnessGoals = parsed.fitnessGoals || fitnessGoals;
      loginCode = parsed.loginCode || loginCode;
    } else {
      throw new Error("Plain text");
    }
  } catch (e) {
    // Plain-text medical context (e.g., from direct raw SQL insertions)
    healthSummary = p.medical_context || '';
    if (nameLower.includes('son') || nameLower.includes('aarav') || nameLower.includes('arnav') || nameLower.includes('goutham')) {
      healthSummary = p.medical_context || 'Skinny-fat phenotype (low muscle, high visceral fat). CA student sitting long hours; bad desk posture. Golden rules: 1) Attach a performance protein "topper" to every household meal. 2) Strategic carb tapering post-7:00 PM. 3) NEAT breaks every 45-60 mins.';
      nutritionalNeeds = 'Performance & Arm Hypertrophy Diet: 120g protein target. Gut-sweeper (Chia/Sabja + Dates & Almonds at 7:30 AM), Satiety bridge (Sprouted Moong/Chana at 12:30 PM), Low-GI Sattu drink (5:30 PM). Post-7 PM workout protein toppers: Group A (Chicken/Fish + Egg whites) / Group B (Soya Chunks + Greek Yogurt/Paneer). Tapered evening carbs.';
      fitnessGoals = 'Arm Hypertrophy & 7-Day Dumbbell Split (7:00 PM), Desk Posture Warmup (6:45 PM), and NEAT Squat/Pacing Breaks every 45-60 mins during CA study.';
      loginCode = '2005';
    } else if (nameLower.includes('father') || nameLower.includes('rajesh')) {
      nutritionalNeeds = 'Requires heavily alkaline, cooling, and easily digestible whole foods. Avoid fiber skins, rough seeds, and acidic citrus fruits.';
      fitnessGoals = '30 mins of daily restorative joint mobility exercises, deep pranayama, and posture alignment.';
      loginCode = '1972';
    } else if (nameLower.includes('mother') || nameLower.includes('sunita')) {
      nutritionalNeeds = 'High-calcium (Paneer, Ragi, Moringa, Milk, Sesame). High-magnesium to relax muscles before bed. Reduced sodium.';
      fitnessGoals = 'Low-impact muscle strengthening (Chair Yoga), shoulder joint mobilizations, and core stabilizing posture drills.';
      loginCode = '1973';
    }
  }

  return {
    id,
    name,
    role: p.role === 'user' ? 'member' : (p.role || 'member'),
    age,
    avatar,
    relationship,
    healthSummary,
    nutritionalNeeds,
    fitnessGoals,
    loginCode,
  };
}

// Fetch Consolidated Data from unified 3-table scheme
export async function dbFetchAll() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not configured.');
  }

  const profilesRaw = await safeQuery('profiles');
  const tasksRaw = await safeQuery('tasks');
  const taskLogsRaw = await safeQuery('task_logs');

  // Register profiles with strict deduplication by ID and lowercase Name
  const rawMappedProfiles = profilesRaw.map(mapProfile);
  const seenProfileKeys = new Set<string>();
  const profiles: UserProfile[] = [];

  for (const p of rawMappedProfiles) {
    const key = p.name.trim().toLowerCase();
    if (!seenProfileKeys.has(key) && !seenProfileKeys.has(p.id)) {
      seenProfileKeys.add(key);
      seenProfileKeys.add(p.id);
      profiles.push(p);
    }
  }

  const finalProfiles = profiles.length > 0 ? profiles : FAMILY_PROFILES;

  if (profiles.length === 0) {
    for (const p of FAMILY_PROFILES) {
      const dbId = getDbUserId(p.id);
      dbToFrontendIdMap[dbId] = p.id;
      frontendToDbIdMap[p.id] = dbId;
    }
  }

  const meals: Meal[] = [];
  const supplements: Supplement[] = [];
  const exercises: Exercise[] = [];
  const prescriptions: DoctorPrescription[] = [];
  const selfGuided: SelfGuidedItem[] = [];
  const changeRequests: ChangeRequest[] = [];

  for (const t of tasksRaw) {
    const taskId = getStringForUuid(t.id);
    const memberId = getFrontendUserId(t.user_id);

    let metadata: any = null;
    try {
      metadata = JSON.parse(t.description || '{}');
    } catch (e) {
      metadata = {
        description: t.description || '',
        entity_type: t.task_type === 'meal' ? 'meal' : (t.task_type === 'fitness' ? 'exercise' : 'supplement')
      };
    }

    const entityType = metadata.entity_type || (t.task_type === 'meal' ? 'meal' : (t.task_type === 'fitness' ? 'exercise' : 'supplement'));

    if (entityType === 'meal') {
      let mealType = metadata.meal_type || metadata.type;
      if (!mealType) {
        const titleLower = t.title.toLowerCase();
        if (titleLower.includes('breakfast') || titleLower.includes('bf')) mealType = 'breakfast';
        else if (titleLower.includes('lunch')) mealType = 'lunch';
        else if (titleLower.includes('snack') || titleLower.includes('sattu') || titleLower.includes('shake')) mealType = 'snack';
        else if (titleLower.includes('dinner') || titleLower.includes('curry')) mealType = 'dinner';
        else mealType = 'lunch';
      }

      meals.push({
        id: taskId,
        memberId,
        type: mealType,
        name: t.title,
        description: metadata.description || metadata.text || t.description || '',
        timing: t.suggested_time || '',
        portionSize: metadata.portion_size || metadata.portionSize || ''
      });

    } else if (entityType === 'supplement') {
      supplements.push({
        id: taskId,
        memberId,
        name: t.title,
        description: metadata.description || t.description || '',
        timing: t.suggested_time || '',
        isMandatory: metadata.is_mandatory !== undefined ? metadata.is_mandatory : true
      });

    } else if (entityType === 'exercise') {
      exercises.push({
        id: taskId,
        memberId,
        name: t.title,
        description: metadata.description || t.description || '',
        durationMinutes: Number(metadata.duration_minutes || metadata.durationMinutes || 30),
        timing: t.suggested_time || ''
      });

    } else if (entityType === 'prescription') {
      prescriptions.push({
        id: taskId,
        date: t.suggested_time || '',
        doctorName: metadata.doctor_name || 'Unknown Doctor',
        specialty: metadata.specialty || 'General',
        patientId: memberId,
        title: t.title,
        fileName: metadata.file_name || '',
        summary: metadata.summary || t.description || '',
        isOfficial: metadata.is_official !== undefined ? metadata.is_official : true
      });

    } else if (entityType === 'self_guided') {
      selfGuided.push({
        id: taskId,
        date: metadata.date || '',
        memberId,
        type: metadata.type || 'meal',
        name: t.title,
        details: metadata.details || t.description || '',
        completed: metadata.completed || false,
        portionSize: metadata.portion_size || '',
        timing: metadata.timing || t.suggested_time || ''
      });

    } else if (entityType === 'change_request') {
      changeRequests.push({
        id: taskId,
        date: metadata.date || '',
        memberId,
        memberName: metadata.member_name || 'Member',
        type: metadata.type || 'meal',
        title: t.title,
        description: metadata.description || t.description || '',
        status: metadata.status || 'pending'
      });
    }
  }

  // Parse task logs
  const mealLogs: DailyMealLog[] = [];
  const supplementLogs: DailySupplementLog[] = [];
  const exerciseLogs: DailyExerciseLog[] = [];

  for (const log of taskLogsRaw) {
    const logId = getStringForUuid(log.id);
    const taskId = getStringForUuid(log.task_id);
    const task = tasksRaw.find(t => t.id === log.task_id);
    if (!task) continue;

    const memberId = getFrontendUserId(task.user_id);

    let metadata: any = null;
    try {
      metadata = JSON.parse(log.notes || '{}');
    } catch (e) {
      metadata = {};
    }

    let metadataTask: any = null;
    try {
      metadataTask = JSON.parse(task.description || '{}');
    } catch (e) {}

    const entityType = metadataTask?.entity_type || (task.task_type === 'meal' ? 'meal' : (task.task_type === 'fitness' ? 'exercise' : 'supplement'));

    if (entityType === 'meal') {
      let status: any = log.status;
      if (!status) {
        status = metadata.status || 'eaten';
      } else if (status === 'modified') {
        status = 'different';
      }

      mealLogs.push({
        id: logId,
        date: log.log_date || '',
        memberId,
        mealId: taskId,
        mealType: metadataTask?.meal_type || 'lunch',
        status,
        alternativeDetails: metadata.alternative_details || '',
        portionEaten: metadata.portion_eaten || '',
        userNote: metadata.user_note || log.notes || '',
      });

    } else if (entityType === 'supplement') {
      const completed = log.status !== 'skipped' && (metadata.completed !== false);
      supplementLogs.push({
        id: logId,
        date: log.log_date || '',
        memberId,
        supplementId: taskId,
        completed,
        timeTaken: metadata.time_taken || '',
        userNote: metadata.user_note || log.notes || '',
      });

    } else if (entityType === 'exercise') {
      const completed = log.status !== 'skipped' && (metadata.completed !== false);
      exerciseLogs.push({
        id: logId,
        date: log.log_date || '',
        memberId,
        exerciseId: taskId,
        completed,
        timeCompleted: metadata.time_completed || '',
        flexibleSlot: metadata.flexible_slot || 'anytime',
        userNote: metadata.user_note || log.notes || '',
      });
    }
  }

  return {
    profiles: finalProfiles,
    meals,
    supplements,
    exercises,
    mealLogs,
    supplementLogs,
    exerciseLogs,
    prescriptions,
    selfGuided,
    changeRequests,
  };
}

// Seed the exact table structures in Supabase with structural constraints
export async function dbSeedAll(
  initialProfiles: UserProfile[],
  initialMeals: Meal[],
  initialSupplements: Supplement[],
  initialExercises: Exercise[],
  initialPrescriptions: DoctorPrescription[],
  initialSelfGuided: SelfGuidedItem[],
  initialChangeRequests: ChangeRequest[]
) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase not configured');

  // 1. Seed profiles table
  const profileRows = initialProfiles.map(p => {
    const dbId = getDbUserId(p.id);
    const medicalContext = JSON.stringify({
      age: p.age,
      avatar: p.avatar,
      relationship: p.relationship,
      healthSummary: p.healthSummary,
      nutritionalNeeds: p.nutritionalNeeds,
      fitnessGoals: p.fitnessGoals,
      loginCode: p.loginCode
    });

    return {
      id: dbId,
      name: p.name,
      role: p.role === 'member' ? 'user' : (p.role || 'user'),
      medical_context: medicalContext,
      created_at: new Date().toISOString()
    };
  });

  const { error: pError } = await client.from('profiles').upsert(profileRows, { onConflict: 'id' });
  if (pError) {
    console.warn("Seeding profiles encountered issues (likely profiles_id_fkey FK). Skipping profiles seeding...", pError.message);
  }

  // 2. Seed tasks table
  const taskRows: any[] = [];

  for (const m of initialMeals) {
    taskRows.push({
      id: getUuidForString(m.id),
      user_id: getDbUserId(m.memberId),
      title: m.name,
      suggested_time: m.timing,
      task_type: 'meal',
      description: JSON.stringify({
        entity_type: 'meal',
        meal_type: m.type,
        portion_size: m.portionSize || '',
        description: m.description
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const s of initialSupplements) {
    taskRows.push({
      id: getUuidForString(s.id),
      user_id: getDbUserId(s.memberId),
      title: s.name,
      suggested_time: s.timing,
      task_type: 'mandatory_intake',
      description: JSON.stringify({
        entity_type: 'supplement',
        is_mandatory: s.isMandatory,
        description: s.description
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const e of initialExercises) {
    taskRows.push({
      id: getUuidForString(e.id),
      user_id: getDbUserId(e.memberId),
      title: e.name,
      suggested_time: e.timing,
      task_type: 'fitness',
      description: JSON.stringify({
        entity_type: 'exercise',
        duration_minutes: e.durationMinutes,
        description: e.description
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const rx of initialPrescriptions) {
    taskRows.push({
      id: getUuidForString(rx.id),
      user_id: getDbUserId(rx.patientId),
      title: rx.title,
      suggested_time: rx.date,
      task_type: 'mandatory_intake',
      description: JSON.stringify({
        entity_type: 'prescription',
        doctor_name: rx.doctorName,
        specialty: rx.specialty,
        file_name: rx.fileName,
        summary: rx.summary,
        is_official: rx.isOfficial
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const sg of initialSelfGuided) {
    taskRows.push({
      id: getUuidForString(sg.id),
      user_id: getDbUserId(sg.memberId),
      title: sg.name,
      suggested_time: sg.timing || sg.date,
      task_type: sg.type === 'meal' ? 'meal' : (sg.type === 'exercise' ? 'fitness' : 'mandatory_intake'),
      description: JSON.stringify({
        entity_type: 'self_guided',
        type: sg.type,
        details: sg.details || '',
        completed: sg.completed,
        portion_size: sg.portionSize || '',
        date: sg.date
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const cr of initialChangeRequests) {
    taskRows.push({
      id: getUuidForString(cr.id),
      user_id: getDbUserId(cr.memberId),
      title: cr.title,
      suggested_time: cr.date,
      task_type: 'mandatory_intake',
      description: JSON.stringify({
        entity_type: 'change_request',
        type: cr.type,
        description: cr.description,
        status: cr.status,
        member_name: cr.memberName,
        date: cr.date
      }),
      created_at: new Date().toISOString()
    });
  }

  if (taskRows.length > 0) {
    const { error: tError } = await client.from('tasks').upsert(taskRows, { onConflict: 'id' });
    if (tError) {
      console.error("Failed to seed tasks:", tError.message);
      throw new Error(`Seeding tasks failed: ${tError.message}`);
    }
  }
}

// DB Write Helper wrapper
async function safeWrite(tableName: string, operation: (client: any) => Promise<any>) {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not configured.');
  }
  const result = await operation(client);
  if (result.error) {
    console.error(`Supabase write error on table [${tableName}]:`, result.error.message);
    throw result.error;
  }
  return result.data;
}

export async function insertMeal(meal: Meal) {
  const row = {
    id: getUuidForString(meal.id),
    user_id: getDbUserId(meal.memberId),
    title: meal.name,
    suggested_time: meal.timing,
    task_type: 'meal',
    description: JSON.stringify({
      entity_type: 'meal',
      meal_type: meal.type,
      portion_size: meal.portionSize || '',
      description: meal.description
    }),
    created_at: new Date().toISOString()
  };
  return safeWrite('tasks', client => client.from('tasks').upsert(row));
}

export async function deleteMeal(id: string) {
  const uuid = getUuidForString(id);
  return safeWrite('tasks', client => client.from('tasks').delete().eq('id', uuid));
}

export async function insertSupplement(supp: Supplement) {
  const row = {
    id: getUuidForString(supp.id),
    user_id: getDbUserId(supp.memberId),
    title: supp.name,
    suggested_time: supp.timing,
    task_type: 'mandatory_intake',
    description: JSON.stringify({
      entity_type: 'supplement',
      is_mandatory: supp.isMandatory,
      description: supp.description
    }),
    created_at: new Date().toISOString()
  };
  return safeWrite('tasks', client => client.from('tasks').upsert(row));
}

export async function deleteSupplement(id: string) {
  const uuid = getUuidForString(id);
  return safeWrite('tasks', client => client.from('tasks').delete().eq('id', uuid));
}

export async function insertExercise(ex: Exercise) {
  const row = {
    id: getUuidForString(ex.id),
    user_id: getDbUserId(ex.memberId),
    title: ex.name,
    suggested_time: ex.timing,
    task_type: 'fitness',
    description: JSON.stringify({
      entity_type: 'exercise',
      duration_minutes: ex.durationMinutes,
      description: ex.description
    }),
    created_at: new Date().toISOString()
  };
  return safeWrite('tasks', client => client.from('tasks').upsert(row));
}

export async function deleteExercise(id: string) {
  const uuid = getUuidForString(id);
  return safeWrite('tasks', client => client.from('tasks').delete().eq('id', uuid));
}

export async function upsertMealLog(log: DailyMealLog) {
  const taskId = getUuidForString(log.mealId);
  const logId = getUuidForString(log.id);

  let status: string | null = null;
  if (log.status === 'skipped') status = 'skipped';
  if (log.status === 'different') status = 'modified';

  const notes = JSON.stringify({
    status: log.status,
    portion_eaten: log.portionEaten,
    alternative_details: log.alternativeDetails,
    user_note: log.userNote
  });

  const row = {
    id: logId,
    task_id: taskId,
    log_date: log.date,
    status,
    notes,
    updated_at: new Date().toISOString()
  };

  return safeWrite('task_logs', client => client.from('task_logs').upsert(row));
}

export async function upsertSupplementLog(log: DailySupplementLog) {
  const taskId = getUuidForString(log.supplementId);
  const logId = getUuidForString(log.id);

  const status = log.completed ? null : 'skipped';
  const notes = JSON.stringify({
    completed: log.completed,
    time_taken: log.timeTaken,
    user_note: log.userNote
  });

  const row = {
    id: logId,
    task_id: taskId,
    log_date: log.date,
    status,
    notes,
    updated_at: new Date().toISOString()
  };

  return safeWrite('task_logs', client => client.from('task_logs').upsert(row));
}

export async function upsertExerciseLog(log: DailyExerciseLog) {
  const taskId = getUuidForString(log.exerciseId);
  const logId = getUuidForString(log.id);

  const status = log.completed ? null : 'skipped';
  const notes = JSON.stringify({
    completed: log.completed,
    time_completed: log.timeCompleted,
    flexible_slot: log.flexibleSlot,
    user_note: log.userNote
  });

  const row = {
    id: logId,
    task_id: taskId,
    log_date: log.date,
    status,
    notes,
    updated_at: new Date().toISOString()
  };

  return safeWrite('task_logs', client => client.from('task_logs').upsert(row));
}

export async function insertChangeRequest(req: ChangeRequest) {
  const row = {
    id: getUuidForString(req.id),
    user_id: getDbUserId(req.memberId),
    title: req.title,
    suggested_time: req.date,
    task_type: 'mandatory_intake',
    description: JSON.stringify({
      entity_type: 'change_request',
      type: req.type,
      description: req.description,
      status: req.status,
      member_name: req.memberName,
      date: req.date
    }),
    created_at: new Date().toISOString()
  };
  return safeWrite('tasks', client => client.from('tasks').upsert(row));
}

export async function updateChangeRequestStatus(id: string, status: 'approved' | 'dismissed') {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase not configured');
  const uuid = getUuidForString(id);

  const { data, error } = await client.from('tasks').select('*').eq('id', uuid).single();
  if (error) throw error;

  let metadata: any = {};
  try {
    metadata = JSON.parse(data.description || '{}');
  } catch (e) {}

  metadata.status = status;

  const { error: updateError } = await client.from('tasks').update({
    description: JSON.stringify(metadata)
  }).eq('id', uuid);

  if (updateError) throw updateError;
}

export async function insertPrescription(rx: DoctorPrescription) {
  const row = {
    id: getUuidForString(rx.id),
    user_id: getDbUserId(rx.patientId),
    title: rx.title,
    suggested_time: rx.date,
    task_type: 'mandatory_intake',
    description: JSON.stringify({
      entity_type: 'prescription',
      doctor_name: rx.doctorName,
      specialty: rx.specialty,
      file_name: rx.fileName,
      summary: rx.summary,
      is_official: rx.isOfficial
    }),
    created_at: new Date().toISOString()
  };
  return safeWrite('tasks', client => client.from('tasks').upsert(row));
}

export async function deletePrescription(id: string) {
  const uuid = getUuidForString(id);
  return safeWrite('tasks', client => client.from('tasks').delete().eq('id', uuid));
}

export async function insertSelfGuided(item: SelfGuidedItem) {
  const row = {
    id: getUuidForString(item.id),
    user_id: getDbUserId(item.memberId),
    title: item.name,
    suggested_time: item.timing || item.date,
    task_type: item.type === 'meal' ? 'meal' : (item.type === 'exercise' ? 'fitness' : 'mandatory_intake'),
    description: JSON.stringify({
      entity_type: 'self_guided',
      type: item.type,
      details: item.details || '',
      completed: item.completed,
      portion_size: item.portionSize || '',
      date: item.date
    }),
    created_at: new Date().toISOString()
  };
  return safeWrite('tasks', client => client.from('tasks').upsert(row));
}

export async function deleteSelfGuided(id: string) {
  const uuid = getUuidForString(id);
  return safeWrite('tasks', client => client.from('tasks').delete().eq('id', uuid));
}

export async function updateSelfGuidedCompletion(id: string, completed: boolean) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase not configured');
  const uuid = getUuidForString(id);

  const { data, error } = await client.from('tasks').select('*').eq('id', uuid).single();
  if (error) throw error;

  let metadata: any = {};
  try {
    metadata = JSON.parse(data.description || '{}');
  } catch (e) {}

  metadata.completed = completed;

  const { error: updateError } = await client.from('tasks').update({
    description: JSON.stringify(metadata)
  }).eq('id', uuid);

  if (updateError) throw updateError;
}

export async function replaceMemberPlan(
  memberId: string,
  newMeals: Meal[],
  newSupplements: Supplement[],
  newExercises: Exercise[]
) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase not configured');

  const dbUserId = getDbUserId(memberId);

  // Fetch all tasks for this user, check their metadata type, and delete them
  const { data: tasks, error } = await client.from('tasks').select('id, description, task_type').eq('user_id', dbUserId);
  if (error) throw error;

  const idsToDelete: string[] = [];
  if (tasks) {
    for (const t of tasks) {
      let metadata: any = {};
      try {
        metadata = JSON.parse(t.description || '{}');
      } catch (e) {}
      const entityType = metadata.entity_type || (t.task_type === 'meal' ? 'meal' : (t.task_type === 'fitness' ? 'exercise' : 'supplement'));
      if (entityType === 'meal' || entityType === 'supplement' || entityType === 'exercise') {
        idsToDelete.push(t.id);
      }
    }
  }

  if (idsToDelete.length > 0) {
    const { error: deleteError } = await client.from('tasks').delete().in('id', idsToDelete);
    if (deleteError) throw deleteError;
  }

  // Insertions
  const taskRows: any[] = [];
  for (const m of newMeals) {
    taskRows.push({
      id: getUuidForString(m.id),
      user_id: dbUserId,
      title: m.name,
      suggested_time: m.timing,
      task_type: 'meal',
      description: JSON.stringify({
        entity_type: 'meal',
        meal_type: m.type,
        portion_size: m.portionSize || '',
        description: m.description
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const s of newSupplements) {
    taskRows.push({
      id: getUuidForString(s.id),
      user_id: dbUserId,
      title: s.name,
      suggested_time: s.timing,
      task_type: 'mandatory_intake',
      description: JSON.stringify({
        entity_type: 'supplement',
        is_mandatory: s.isMandatory,
        description: s.description
      }),
      created_at: new Date().toISOString()
    });
  }

  for (const e of newExercises) {
    taskRows.push({
      id: getUuidForString(e.id),
      user_id: dbUserId,
      title: e.name,
      suggested_time: e.timing,
      task_type: 'fitness',
      description: JSON.stringify({
        entity_type: 'exercise',
        duration_minutes: e.durationMinutes,
        description: e.description
      }),
      created_at: new Date().toISOString()
    });
  }

  if (taskRows.length > 0) {
    const { error: insertError } = await client.from('tasks').insert(taskRows);
    if (insertError) throw insertError;
  }
}
