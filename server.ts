/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { 
  isSupabaseConfigured,
  dbFetchAll,
  dbSeedAll,
  insertMeal,
  deleteMeal,
  insertSupplement,
  deleteSupplement,
  insertExercise,
  deleteExercise,
  upsertMealLog,
  upsertSupplementLog,
  upsertExerciseLog,
  insertChangeRequest,
  updateChangeRequestStatus,
  insertPrescription,
  deletePrescription,
  insertSelfGuided,
  deleteSelfGuided,
  updateSelfGuidedCompletion,
  replaceMemberPlan
} from './server_supabase';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Google Gemini API securely on the server
// Fallback to the user's provided key if GEMINI_API_KEY is not defined in the environment
const apiKey = process.env.GEMINI_API_KEY || "AQ.Ab8RN6KWZ5NlTmDwrwMBmArbfn3IdvQpiqRa0qol3voYPHrPqQ";
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// AI Plan Generation Endpoint
app.post('/api/generate-plan', async (req, res) => {
  try {
    const { 
      memberName, 
      healthSummary, 
      nutritionalNeeds, 
      fitnessGoals, 
      prescriptions 
    } = req.body;

    if (!memberName) {
      return res.status(400).json({ error: 'Missing required field: memberName' });
    }

    // Construct a comprehensive medical & lifestyle context prompt for Gemini
    const promptText = `
      You are an expert Indian clinical dietician, senior physiotherapist, and family health coach.
      Create a highly customized, medically safe, and nutritious daily routine (including meals, supplements, and physical exercises) for:
      
      Patient Name: ${memberName}
      Health & Medical Summary: ${healthSummary || "No critical medical history recorded."}
      Specific Nutritional Guidelines: ${nutritionalNeeds || "General balanced diet."}
      Fitness & Joint Mobility Goals: ${fitnessGoals || "General physical movement."}
      Official Doctor Prescriptions / Advisories: 
      ${prescriptions && prescriptions.length > 0 
        ? prescriptions.map((p: any) => `- [${p.title}] prescribed by ${p.doctorName} (${p.specialty}): "${p.summary}"`).join('\n')
        : "No official doctor's prescriptions registered."
      }

      CRITICAL CLINICAL & DIETARY RULES FOR INDEPENDENT PROFILES:
      1. Rajesh Sharma (Father, 54, Colon Ulcer / outdoor commuter):
         - Absolutely NO spicy foods, NO raw onion/capsicum, NO deep frying, NO heavy fiber skins.
         - Meals MUST be highly cooling, fermented, soft, and soothing (e.g. Ragi Kanji, Soft Khichdi, Sattu sherbet, bottle gourd/lauki, sweet curd).
         - Supplements MUST include Mesacol tablet and mid-day hydration ORS.
         - Exercises MUST be gentle joint mobility, stretching, and cooling pranayama.
      2. Sunita Sharma (Mother, 54, Osteoporosis / Joint & sleep issues):
         - Meals MUST be rich in plant/dairy calcium & magnesium (e.g. paneer, sesame/til, moringa, makhana, ragi, milk).
         - Supplements MUST include Calcium + D3 after dinner and Magnesium Bisglycinate before bed.
         - Exercises MUST be low-impact posture alignment (Chair Yoga) and light resistance band shoulder pulls. Avoid heavy jumping or deep spinal twists.
      3. Goutham Sharma (Son, 21, Sedentary CA Student / Skinny-fat / Arm Hypertrophy):
         - Meals MUST hit 120g protein target with performance add-ons: Gut-sweeper (Chia/Sabja + Dates & Almonds at 7:30 AM), Satiety bridge (Sprouted Moong/Chana at 12:30 PM), Low-GI Sattu drink (5:30 PM), and Arm Hypertrophy Post-Workout Dinner toppers (Group A: Chicken/Fish + Egg Whites / Group B: Soya Chunks + Greek Yogurt/Paneer). Always attach protein toppers to household meals and taper evening carbs.
         - Supplements MUST include Omega-3 and multivitamins to address screen-time fatigue.
         - Exercises MUST be Desk-posture corrections, Arm Hypertrophy Dumbbell Split (7:00 PM), and NEAT squat/pacing breaks every 45-60 mins during study hours.

      Return the response in a strict, beautifully detailed JSON format containing "meals" (4 meals: breakfast, lunch, snack, dinner), "supplements" (recommended or mandatory pills/drinks), and "exercises" (daily activities with durations). Do not write anything other than the JSON object.
    `;

    // Query Gemini 3.5 Flash for rapid, structured response
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: promptText,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            meals: {
              type: Type.ARRAY,
              description: "Array of exactly 4 daily meals (breakfast, lunch, snack, dinner) tailored to the patient.",
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { 
                    type: Type.STRING, 
                    description: "Must be one of 'breakfast', 'lunch', 'snack', 'dinner'" 
                  },
                  name: { type: Type.STRING, description: "Name of the Indian meal/dish" },
                  description: { type: Type.STRING, description: "Detailed clinical description, benefits, and preparation notes" },
                  timing: { type: Type.STRING, description: "Suggested timing, e.g., '08:30 AM'" },
                  portionSize: { type: Type.STRING, description: "Specific weight or serving size instructions, e.g. '1 bowl (150g)'" }
                },
                required: ["type", "name", "description", "timing", "portionSize"]
              }
            },
            supplements: {
              type: Type.ARRAY,
              description: "Pills, powders, or drinks that must be taken.",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Name of the tablet or supplement" },
                  description: { type: Type.STRING, description: "Medical reasoning and clinical instructions" },
                  timing: { type: Type.STRING, description: "When to take, e.g. 'After Breakfast', '30 mins before Bed'" },
                  isMandatory: { type: Type.BOOLEAN, description: "True if prescribed by doctor or highly critical" }
                },
                required: ["name", "description", "timing", "isMandatory"]
              }
            },
            exercises: {
              type: Type.ARRAY,
              description: "Physical rehabilitation or workouts.",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Name of exercise/stretch" },
                  description: { type: Type.STRING, description: "Clear biomechanical execution instructions" },
                  durationMinutes: { type: Type.INTEGER, description: "Duration in minutes" },
                  timing: { type: Type.STRING, description: "When to perform, e.g., '07:00 AM' or '07:00 PM'" }
                },
                required: ["name", "description", "durationMinutes", "timing"]
              }
            }
          },
          required: ["meals", "supplements", "exercises"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response text received from Gemini API");
    }

    const parsedPlan = JSON.parse(resultText);
    res.json(parsedPlan);
  } catch (error: any) {
    console.error("Gemini Plan Generation Error:", error);
    res.status(500).json({ 
      error: "Failed to generate health plan using AI", 
      details: error.message || error 
    });
  }
});

// Supabase Connection Status
app.get('/api/supabase-status', (req, res) => {
  res.json({
    configured: isSupabaseConfigured(),
    url: process.env.SUPABASE_URL ? 'set' : 'not_set',
    key: (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY) ? 'set' : 'not_set'
  });
});

// Fetch Consolidated Data from Supabase
app.get('/api/data', async (req, res) => {
  try {
    if (!isSupabaseConfigured()) {
      return res.status(400).json({ 
        error: 'not_configured', 
        message: 'Supabase URL or Key is missing from environment secrets.' 
      });
    }
    const data = await dbFetchAll();
    res.json(data);
  } catch (error: any) {
    console.error("Database fetch error:", error);
    
    // Check if it is a table-not-found / relation-not-found error (PG code 42P01)
    const isSchemaMissing = error && (
      error.code === '42P01' || 
      (error.message && (
        error.message.includes('relation') && 
        (error.message.includes('does not exist') || error.message.includes('not found'))
      ))
    );

    if (isSchemaMissing) {
      return res.json({
        schemaUninitialized: true,
        message: 'The required database tables are missing or not created yet in your Supabase database schema.',
        code: error.code || '42P01'
      });
    }

    res.status(500).json({ 
      error: 'fetch_failed', 
      message: error.message || String(error),
      code: error.code || 'UNKNOWN'
    });
  }
});

// Seed & Initialize Database tables
app.post('/api/initialize', async (req, res) => {
  try {
    if (!isSupabaseConfigured()) {
      return res.status(400).json({ error: 'not_configured' });
    }
    const { profiles, meals, supplements, exercises, prescriptions, selfGuided, changeRequests } = req.body;
    await dbSeedAll(profiles, meals, supplements, exercises, prescriptions, selfGuided, changeRequests);
    res.json({ success: true, message: 'Database successfully seeded with default data!' });
  } catch (error: any) {
    console.error("Database seed error:", error);
    res.status(500).json({ error: 'seed_failed', message: error.message || String(error) });
  }
});

// Meal Endpoints
app.post('/api/meals', async (req, res) => {
  try {
    await insertMeal(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/meals/:id', async (req, res) => {
  try {
    await deleteMeal(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Supplement Endpoints
app.post('/api/supplements', async (req, res) => {
  try {
    await insertSupplement(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/supplements/:id', async (req, res) => {
  try {
    await deleteSupplement(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Exercise Endpoints
app.post('/api/exercises', async (req, res) => {
  try {
    await insertExercise(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/exercises/:id', async (req, res) => {
  try {
    await deleteExercise(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Logs Endpoints
app.post('/api/meal-logs', async (req, res) => {
  try {
    await upsertMealLog(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/supplement-logs', async (req, res) => {
  try {
    await upsertSupplementLog(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/exercise-logs', async (req, res) => {
  try {
    await upsertExerciseLog(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Change Request Endpoints
app.post('/api/change-requests', async (req, res) => {
  try {
    await insertChangeRequest(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/change-requests/:id/resolve', async (req, res) => {
  try {
    await updateChangeRequestStatus(req.params.id, req.body.status);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Prescription Endpoints
app.post('/api/prescriptions', async (req, res) => {
  try {
    await insertPrescription(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/prescriptions/:id', async (req, res) => {
  try {
    await deletePrescription(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Self-Guided Habit Endpoints
app.post('/api/self-guided', async (req, res) => {
  try {
    await insertSelfGuided(req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/self-guided/:id', async (req, res) => {
  try {
    await deleteSelfGuided(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/self-guided/:id/toggle', async (req, res) => {
  try {
    await updateSelfGuidedCompletion(req.params.id, req.body.completed);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk Replace Plan Endpoint
app.post('/api/replace-member-plan', async (req, res) => {
  try {
    const { memberId, newMeals, newSupplements, newExercises } = req.body;
    await replaceMemberPlan(memberId, newMeals, newSupplements, newExercises);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Configure Vite or Static Asset Serving based on environment
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();

export default app;

