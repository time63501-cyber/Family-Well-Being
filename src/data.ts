/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile, Meal, Supplement, Exercise, ChangeRequest, DoctorPrescription, SelfGuidedItem, InventoryItem } from './types';

export const FAMILY_PROFILES: UserProfile[] = [
  {
    id: 'rajesh-1',
    name: 'Rajesh Sharma',
    role: 'member',
    age: 54,
    avatar: '👨🏽‍💼',
    relationship: 'Father',
    healthSummary: 'Colon ulcer patient, works in outdoors/40°C environments. Prone to heat stroke and dehydration.',
    nutritionalNeeds: 'Soft, ulcer-friendly, highly-hydrating & cooling foods. Non-spicy, low-acid, low-fiber.',
    fitnessGoals: 'Gentle joint mobility, daily stretching, heat recovery & heart wellness.',
    loginCode: '1972',
  },
  {
    id: 'sunita-2',
    name: 'Sunita Sharma',
    role: 'member',
    age: 54,
    avatar: '👩🏽‍🍳',
    relationship: 'Mother',
    healthSummary: 'History of fractures, generalized body pain, chronic sleep issues.',
    nutritionalNeeds: 'Bone-density support diet, rich in calcium & magnesium. Anti-inflammatory spices (haldi, ginger).',
    fitnessGoals: 'Bone strengthening (chair yoga, light resistance bands), sleep quality improvement.',
    loginCode: '1973',
  },
  {
    id: 'goutham-3',
    name: 'Goutham Sharma',
    role: 'member',
    age: 21,
    avatar: '👨🏽‍💻',
    relationship: 'Son (CA Student)',
    healthSummary: 'Skinny-fat phenotype (low muscle, high visceral fat). CA student sitting long hours; bad desk posture. Golden rules: 1) Attach a performance protein "topper" to every household meal. 2) Strategic carb tapering post-7:00 PM. 3) NEAT breaks every 45-60 mins.',
    nutritionalNeeds: 'Performance & Arm Hypertrophy Diet: 120g protein target. Gut-sweeper (Chia/Sabja + Dates & Almonds at 7:30 AM), Satiety bridge (Sprouted Moong/Chana at 12:30 PM), Low-GI Sattu drink (5:30 PM). Post-7 PM workout protein toppers: Group A (Chicken/Fish + Egg whites) / Group B (Soya Chunks + Greek Yogurt/Paneer). Tapered evening carbs.',
    fitnessGoals: 'Arm Hypertrophy & 7-Day Dumbbell Split (7:00 PM), Desk Posture Warmup (6:45 PM), and NEAT Squat/Pacing Breaks every 45-60 mins during CA study.',
    loginCode: '2005',
  },
];

export const INITIAL_MEALS: Meal[] = [
  // Rajesh (Father) - Ulcer-friendly, soft, cooling
  {
    id: 'meal-rajesh-bf',
    memberId: 'rajesh-1',
    type: 'breakfast',
    name: 'Thandi Ragi Kanji (Ragi Porridge) & Watermelon',
    description: 'Fermented overnight ragi porridge with diluted buttermilk. Highly cooling, non-spicy, soothing for the gut lining.',
    timing: '08:30 AM',
    portionSize: '1 medium bowl kanji + 150g watermelon cubes',
  },
  {
    id: 'meal-rajesh-lunch',
    memberId: 'rajesh-1',
    type: 'lunch',
    name: 'Soft Moong Dal Khichdi with Ghee & Curd Rice',
    description: 'Well-cooked rice and split green gram with a splash of pure A2 cow ghee. Served with cold fresh curd.',
    timing: '01:30 PM',
    portionSize: '1 plate khichdi + 1 bowl sweet curd',
  },
  {
    id: 'meal-rajesh-snack',
    memberId: 'rajesh-1',
    type: 'snack',
    name: 'Coconut Water & Sattu Sherbet',
    description: 'Fresh tender coconut water followed by roasted chana (sattu) powder mixed with cold water, lemon, and mint. Excellent for heat-stroke prevention.',
    timing: '04:30 PM',
    portionSize: '1 whole coconut + 1 glass sattu drink',
  },
  {
    id: 'meal-rajesh-dinner',
    memberId: 'rajesh-1',
    type: 'dinner',
    name: 'Stewed Lauki (Bottle Gourd) with Soft Rice',
    description: 'Boiled lauki seasoned only with cumin and turmeric. Easy digestion, ensures a peaceful stomach before sleeping.',
    timing: '08:00 PM',
    portionSize: '1 bowl lauki sabzi + 1 small cup soft boiled rice',
  },

  // Sunita (Mother) - Calcium, anti-inflammatory
  {
    id: 'meal-sunita-bf',
    memberId: 'sunita-2',
    type: 'breakfast',
    name: 'Sprouted Moong Cheela with Sesame Chutney',
    description: 'Lentil crepes loaded with calcium. Chutney made from roasted sesame (til) seeds which are rich in plant calcium.',
    timing: '08:30 AM',
    portionSize: '2 small cheelas + 2 tbsp til chutney',
  },
  {
    id: 'meal-sunita-lunch',
    memberId: 'sunita-2',
    type: 'lunch',
    name: 'Paneer Bhurji, Jowar Roti & Moringa Soup',
    description: 'Calcium-packed paneer with home-made jowar (sorghum) flatbread. Side of anti-inflammatory moringa leaf broth.',
    timing: '01:30 PM',
    portionSize: '100g paneer + 1 jowar roti + 1 cup moringa soup',
  },
  {
    id: 'meal-sunita-snack',
    memberId: 'sunita-2',
    type: 'snack',
    name: 'Makhana (Foxnuts) & Warm Turmeric Golden Milk',
    description: 'Makhana dry roasted with rock salt and black pepper. Served with warm cow milk brewed with fresh haldi (turmeric) and ginger.',
    timing: '05:00 PM',
    portionSize: '1 cup roasted makhana + 1 cup golden milk',
  },
  {
    id: 'meal-sunita-dinner',
    memberId: 'sunita-2',
    type: 'dinner',
    name: 'Oats Khichdi with Mixed Veggies',
    description: 'Steel-cut oats cooked with carrots, spinach, and a pinch of fenugreek (methi) seeds for joint paint management.',
    timing: '08:00 PM',
    portionSize: '1 bowl khichdi',
  },

  // Goutham (Son) - Performance & Arm Hypertrophy Food Plan
  {
    id: 'meal-goutham-gut-sweeper',
    memberId: 'goutham-3',
    type: 'breakfast',
    name: 'The Gut-Sweeper & Brain Energy',
    description: '1 glass water with 1–2 tbsp soaked Chia or Basil (Sabja) seeds + 2–3 Dates + 5 soaked Almonds. Soluble fiber sweeps the digestive tract to reduce visceral fat and provides a micronutrient jumpstart for morning study.',
    timing: '07:30 AM',
    portionSize: '1 glass seed drink + 2-3 dates + 5 soaked almonds',
  },
  {
    id: 'meal-goutham-bf',
    memberId: 'goutham-3',
    type: 'breakfast',
    name: 'Paneer Egg Scramble on Multi-Grain Toast',
    description: 'Acne-conscious high-protein scramble (egg whites and paneer) with clean fats. Brain-essential fuel for accounting audit study blocks.',
    timing: '08:00 AM',
    portionSize: '3 egg whites / 100g paneer + 2 slices whole-wheat toast',
  },
  {
    id: 'meal-goutham-satiety-bridge',
    memberId: 'goutham-3',
    type: 'lunch',
    name: 'Satiety & Digestion Bridge',
    description: '1 bowl (100g) Sprouted Green Moong or Black Chana seasoned with lemon, black salt, and cucumber. High fiber ensures feeling full, preventing post-lunch CA study lethargy.',
    timing: '12:30 PM',
    portionSize: '1 bowl (100g)',
  },
  {
    id: 'meal-goutham-lunch',
    memberId: 'goutham-3',
    type: 'lunch',
    name: 'Household Lunch + Performance Protein Topper',
    description: 'Standard household meal (dal-chawal / roti-sabzi) ALWAYS attached to a performance protein topper (Soya Chunks / Paneer / Chicken Breast). Low-glycemic carbs for sustained brain energy during CA study.',
    timing: '01:30 PM',
    portionSize: '1 plate household meal + 100g soya/chicken topper + salad',
  },
  {
    id: 'meal-goutham-snack',
    memberId: 'goutham-3',
    type: 'snack',
    name: 'Pre-Workout Metabolic Catalyst: Sattu Power Drink',
    description: '40g (4 tbsp) Chana Sattu in 300ml water or buttermilk with roasted cumin and lemon. Low Glycemic Index (~40) provides gradual energy release through 7:00 PM workout without insulin crash.',
    timing: '05:30 PM',
    portionSize: '1 glass (40g Sattu + 300ml water/buttermilk)',
  },
  {
    id: 'meal-goutham-dinner',
    memberId: 'goutham-3',
    type: 'dinner',
    name: 'Arm Hypertrophy Post-Workout Dinner (Carb Tapered)',
    description: 'Group A (Sun, Mon, Wed, Thu): 200g Skinless Chicken Breast / 150g Fish + 3-4 Egg Whites (leucine/mTOR focus). Group B (Tue, Fri, Sat): 100g Soya Chunks + 200g Greek Yogurt (Hung Curd) / 150g Low-Fat Paneer (casein overnight repair). Strictly carb-tapered to burn belly fat during sleep.',
    timing: '08:30 PM',
    portionSize: '150-200g protein topper + small carb portion + large salad',
  },
];

export const INITIAL_SUPPLEMENTS: Supplement[] = [
  // Rajesh (Father)
  {
    id: 'supp-rajesh-mesacol',
    memberId: 'rajesh-1',
    name: 'Mesacol Tablet (1.2g)',
    description: 'Prescribed for ulcerative colitis. Crucial for gut lining repair. Do not skip.',
    timing: 'After Breakfast',
    isMandatory: true,
  },
  {
    id: 'supp-rajesh-ors',
    memberId: 'rajesh-1',
    name: 'ORS Electrolyte Sip',
    description: 'Preventive hydration drink. Sip slowly throughout the outdoor peak heat hours (12 PM - 3 PM).',
    timing: '12:00 PM (Mid-day)',
    isMandatory: true,
  },

  // Sunita (Mother)
  {
    id: 'supp-sunita-calcium',
    memberId: 'sunita-2',
    name: 'Calcium + Vit D3 Tablet',
    description: 'Bone fortification following fracture history. Taken with milk for optimal assimilation.',
    timing: 'After Dinner',
    isMandatory: true,
  },
  {
    id: 'supp-sunita-magnesium',
    memberId: 'sunita-2',
    name: 'Magnesium Bisglycinate',
    description: 'Relaxes muscular tension, relieves body pains, and supports deep restorative sleep.',
    timing: '30 mins before Bed',
    isMandatory: true,
  },

  // Goutham (Son)
  {
    id: 'supp-goutham-multivitamin',
    memberId: 'goutham-3',
    name: 'Omega-3 Fish Oil & Multivitamin',
    description: 'Supports concentration, cognitive fatigue, joint recovery, and overall active metabolic support.',
    timing: 'With Breakfast',
    isMandatory: true,
  },
  {
    id: 'supp-goutham-shake',
    memberId: 'goutham-3',
    name: 'Acne-Safe Protein Shake',
    description: '1 scoop of Plant Protein (Pea/Brown Rice blend) or pure Whey Isolate. Strictly NO whey concentrate to prevent breakouts.',
    timing: '11:30 AM',
    isMandatory: true,
  },
];

export const INITIAL_EXERCISES: Exercise[] = [
  // Rajesh (Father) - Gentle, joint-friendly, recovery
  {
    id: 'ex-rajesh-joints',
    memberId: 'rajesh-1',
    name: 'Gentle Joint Mobility & Sukshma Vyayama',
    description: 'Neck rotations, shoulder shrugs, wrist circles, ankle rotations, and soft knee bends. Prevents stiffness from hot commute travel.',
    durationMinutes: 15,
    timing: '07:00 AM',
  },
  {
    id: 'ex-rajesh-breathing',
    memberId: 'rajesh-1',
    name: 'Cooling Pranayama (Sitali & Sheetkari)',
    description: 'Breath drawn through the tongue or teeth to immediately lower core body temperature. Critical cooling exercise for ulcer/heat protection.',
    durationMinutes: 10,
    timing: '06:30 PM',
  },

  // Sunita (Mother) - Chair yoga & bones
  {
    id: 'ex-sunita-yoga',
    memberId: 'sunita-2',
    name: 'Chair Yoga for Spine & Hip Flexibility',
    description: 'Seated cat-cow stretches, gentle side bends, and supported twists. Relieves chronic back pain without stressful weight loading.',
    durationMinutes: 20,
    timing: '08:00 AM',
  },
  {
    id: 'ex-sunita-bands',
    memberId: 'sunita-2',
    name: 'Slight Resistance Band Shoulder Pulls',
    description: 'Light bands to maintain deltoid strength and increase bone loading. Restores upper skeletal integrity.',
    durationMinutes: 12,
    timing: '05:30 PM',
  },

  // Goutham (Son) - Fat burning & muscle building with 7-Day Dumbbell schedule
  {
    id: 'ex-goutham-neat',
    memberId: 'goutham-3',
    name: 'The NEAT Hack (Study Break)',
    description: 'Set a timer while studying. Every 45 minutes, do 15 body-weight squats or pace the room for 2 minutes to actively target and burn visceral belly fat.',
    durationMinutes: 5,
    timing: 'Every 45 mins',
  },
  {
    id: 'ex-goutham-posture',
    memberId: 'goutham-3',
    name: 'Desk-Posture Warmup Drills',
    description: '10 mins: Dead hangs, deep lunges, wall slides, chin tucks, and chest openers (W-to-Y raises). Critical to correct desk slouching and open shoulders.',
    durationMinutes: 10,
    timing: '06:45 PM',
  },
  {
    id: 'ex-goutham-dumbbell',
    memberId: 'goutham-3',
    name: '7-Day Dumbbell Hypertrophy Split',
    description: 'Mon: Push (DB Floor Press, Standing Shoulder Press, DB Floor Flyes, Tricep Kickbacks - 3-5 sets). Tue: Legs & Core (DB Goblet Squats, Stiff-Legged Deadlifts, Rear Lunges, Crunches). Wed: Pull (DB Rows, DB Pullovers, Bicep Curls). Thu: Active Mobility. Fri: Complete Upper. Sat: Legs B & Core. Sun: CNS Hatha Yoga Recovery.',
    durationMinutes: 45,
    timing: '07:00 PM',
  },
];

export const INITIAL_CHANGE_REQUESTS: ChangeRequest[] = [
  {
    id: 'req-1',
    date: '2026-07-07',
    memberId: 'rajesh-1',
    memberName: 'Rajesh Sharma',
    type: 'meal',
    title: 'Replace Lauki with boiled Pumpkin',
    description: 'Mouth ulcer active today. Lauki felt slightly stringy, soft boiled pumpkin with cumin is smoother.',
    status: 'pending',
  },
  {
    id: 'req-2',
    date: '2026-07-06',
    memberId: 'sunita-2',
    memberName: 'Sunita Sharma',
    type: 'exercise',
    title: 'Postpone bands due to wrist strain',
    description: 'Slight discomfort in right wrist. Would like to focus purely on Chair Yoga for 2 days.',
    status: 'approved',
  },
];

export const INITIAL_PRESCRIPTIONS: DoctorPrescription[] = [
  {
    id: 'rx-rajesh',
    date: '2026-06-15',
    doctorName: 'Dr. Sameer Mehta, MD, DM',
    specialty: 'Senior Gastroenterologist, Max Super Speciality',
    patientId: 'rajesh-1',
    title: 'Colon Ulcer Heat-Recovery & Cooling Diet Sheet',
    fileName: 'dr_mehta_ulcer_cooling_diet.pdf',
    summary: 'Active ulcerative colitis protocol. Patient travels in hot commuter trains; must consume non-acidic, fermented, highly-hydrating items (ragi kanji, bottle gourd, sattu). Explicitly avoid raw onion/capsicum, chilis, and deep frying. Mesacol 1.2g must be taken with meals. Mid-day ORS is mandatory to prevent dehydration cramps.',
    isOfficial: true,
  },
  {
    id: 'rx-sunita',
    date: '2026-06-28',
    doctorName: 'Dr. Anita Sen, MS (Ortho)',
    specialty: 'Head of Joint Reconstruction, Fortis Orthopedics',
    patientId: 'sunita-2',
    title: 'Osteopenia Post-Fracture Exercise & Calcium Re-absorption Guide',
    fileName: 'dr_sen_ortho_rehab_v2.pdf',
    summary: 'Restorative protocol for patient following historical fractures and generalized musculoskeletal pain. Focus on ultra-low-impact postural alignments (Chair Yoga) and light, controlled tension resistance bands to stimulate bone loading. No high-impact load, jumping, or deep sudden twists. Calcium+D3 is compulsory after dinner. Magnesium Bisglycinate required before bed to address joint cramps and chronic insomnia.',
    isOfficial: true,
  },
  {
    id: 'rx-goutham',
    date: '2026-07-02',
    doctorName: 'Dr. K. Raghavan, PhD (Sports Medicine)',
    specialty: 'Human Performance & Ergonomics Advisor',
    patientId: 'goutham-3',
    title: 'Active Core Conditioning & Posture Restoration for Desk Professionals',
    fileName: 'dr_raghavan_posture_strength.pdf',
    summary: 'Prescription for high-sitting desk students facing ergonomic posture fatigue and abdominal fat accumulation. Complete chest expansion and upper back activation (W-to-Y raises, Wall Slides) every 3 hours. Strength circuits scheduled at 7:00 PM (flexible) targeting core stabilizers and posterior chain (squats, glute bridges). Maintain protein targets (110g+) for metabolic health. Supplement Omega-3 and multivitamins to mitigate screen-time cognitive fatigue.',
    isOfficial: true,
  },
];

export const INITIAL_SELF_GUIDED: SelfGuidedItem[] = [
  {
    id: 'self-1',
    date: '2026-07-07',
    memberId: 'goutham-3',
    type: 'meal',
    name: 'Add Extra Scoop Plant Protein in Evening',
    details: 'Custom target to reach 120g protein total.',
    completed: true,
    portionSize: '1 scoop (30g protein)',
    timing: '06:00 PM',
  },
  {
    id: 'self-2',
    date: '2026-07-07',
    memberId: 'sunita-2',
    type: 'exercise',
    name: 'Gentle warm water foot soak before sleeping',
    details: 'Self-guided soothing routine for body pain and deeper sleep.',
    completed: false,
    timing: '09:45 PM',
  },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Pea / Plant Protein Isolate',
    category: 'protein',
    currentQuantity: 250,
    unit: 'g',
    minThreshold: 300,
    notes: 'For Goutham (120g protein goal, acne-safe isolate)',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-2',
    name: 'Eggs (Farm Fresh)',
    category: 'groceries',
    currentQuantity: 6,
    unit: 'pcs',
    minThreshold: 12,
    notes: 'Egg whites for post-workout hypertrophy meals',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-3',
    name: 'Chia & Basil (Sabja) Seeds',
    category: 'groceries',
    currentQuantity: 500,
    unit: 'g',
    minThreshold: 100,
    notes: 'Gut-Sweeper morning drink (7:30 AM)',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-4',
    name: 'Roasted Chana Sattu Powder',
    category: 'groceries',
    currentQuantity: 800,
    unit: 'g',
    minThreshold: 200,
    notes: 'Pre-workout low-GI Sattu drink (5:30 PM)',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-5',
    name: 'Soya Chunks',
    category: 'groceries',
    currentQuantity: 1000,
    unit: 'g',
    minThreshold: 300,
    notes: 'Vegetarian protein topper for household meals',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-6',
    name: 'Greek Yogurt (Hung Curd)',
    category: 'groceries',
    currentQuantity: 2,
    unit: 'tubs (200g)',
    minThreshold: 2,
    notes: 'Casein overnight repair for Group B days',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-7',
    name: 'Calcium + Vit D3 Tablets',
    category: 'supplements',
    currentQuantity: 15,
    unit: 'tablets',
    minThreshold: 10,
    notes: 'Sunita & Rajesh evening supplement',
    lastUpdated: '2026-07-28'
  },
  {
    id: 'inv-8',
    name: 'Soaked Almonds & Dates',
    category: 'groceries',
    currentQuantity: 300,
    unit: 'g',
    minThreshold: 100,
    notes: 'Brain energy for morning study block',
    lastUpdated: '2026-07-28'
  }
];


