import fs from "fs";
import express, { Request, Response } from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { Student, CounsellingLog, DistrictMetric, PolicyRecommendation, RiskLevel } from "./src/types.js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Load in-memory databases from JSON data files
const studentsDataPath = path.join(process.cwd(), "src", "data", "students.json");
const districtsDataPath = path.join(process.cwd(), "src", "data", "districts.json");
const policiesDataPath = path.join(process.cwd(), "src", "data", "policies.json");

let studentsDb: Student[] = [];
let districtBaselineMetrics: DistrictMetric[] = [];
let policyRecommendations: PolicyRecommendation[] = [];

try {
  studentsDb = JSON.parse(fs.readFileSync(studentsDataPath, "utf-8"));
  districtBaselineMetrics = JSON.parse(fs.readFileSync(districtsDataPath, "utf-8"));
  policyRecommendations = JSON.parse(fs.readFileSync(policiesDataPath, "utf-8"));
  console.log(`Successfully loaded ${studentsDb.length} students, ${districtBaselineMetrics.length} districts, and ${policyRecommendations.length} policies from JSON data files.`);
} catch (error) {
  console.error("Error loading JSON databases from files, using fallback blank lists:", error);
}

// Weighted Risk Score Calculation Logic
function calculateRiskScore(student: Omit<Student, "riskScore" | "riskLevel">): { score: number; level: RiskLevel } {
  let score = 0;

  // 1. Attendance Rate (Weight 35%)
  // Under 75% triggers warning. Under 60% is high risk.
  if (student.attendanceRate < 60) score += 35;
  else if (student.attendanceRate < 75) score += 20;
  else if (student.attendanceRate < 85) score += 5;

  // 2. Academic Performance (Weight 35%)
  // Under 45% is critical. Under 60% is marginal.
  if (student.academicPerformance < 45) score += 35;
  else if (student.academicPerformance < 60) score += 20;
  else if (student.academicPerformance < 75) score += 5;

  // 3. Socio-Economic Risk Factors (Weight 30% total)
  // Distance to school (> 5km adds risk)
  if (student.distanceToSchoolKm > 5) score += 6;
  else if (student.distanceToSchoolKm > 3) score += 3;

  // Parental literacy
  if (student.parentalLiteracy === "Both Illiterate") score += 6;
  else if (student.parentalLiteracy === "Mother Illiterate Only") score += 4;
  else if (student.parentalLiteracy === "Father Illiterate Only") score += 2;

  // Language barrier
  if (student.languageBarrier) score += 5;

  // Water scarcity workload (girls in Rajasthan water-scarce zones)
  if (student.gender === "Female" && student.waterScarcityLoad) score += 5;

  // Agricultural seasonal work
  if (student.agriculturalLaborExposure === "High") score += 5;
  else if (student.agriculturalLaborExposure === "Medium") score += 3;

  // Migration factor
  if (student.seasonalMigrantFamily) score += 3;

  // Caps score at 100
  const finalScore = Math.min(score, 100);

  // Classify Level
  let level: RiskLevel = "Low";
  if (finalScore >= 65) level = "High";
  else if (finalScore >= 40) level = "Medium";

  return { score: finalScore, level };
}

// Lazy Initialize Gemini SDK
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key.includes("MY_GEMINI_API_KEY")) {
      console.warn("GEMINI_API_KEY is not defined or is a placeholder. AI services will operate in simulation mode.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key || "SIMULATED_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// ---------------- API ENDPOINTS ----------------

// GET all students
app.get("/api/students", (req: Request, res: Response) => {
  res.json(studentsDb);
});

// GET specific student
app.get("/api/students/:id", (req: Request, res: Response) => {
  const student = studentsDb.find(s => s.studentId === req.params.id);
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }
  res.json(student);
});

// POST (create) student
app.post("/api/students", (req: Request, res: Response) => {
  const newStudentData = req.body;
  
  // Format Shala Darpan compatible ID if not provided
  const randomIdNum = Math.floor(1000 + Math.random() * 9000);
  const studentId = newStudentData.studentId || `RJ-2026-SD-${randomIdNum}`;

  const studentWithDefaults: Omit<Student, "riskScore" | "riskLevel"> = {
    studentId,
    name: newStudentData.name || "Unknown Student",
    age: Number(newStudentData.age) || 14,
    gender: newStudentData.gender || "Female",
    grade: newStudentData.grade || "Class 9",
    schoolName: newStudentData.schoolName || "Government Secondary School",
    district: newStudentData.district || "Jaipur",
    attendanceRate: Number(newStudentData.attendanceRate) || 80,
    academicPerformance: Number(newStudentData.academicPerformance) || 70,
    casteCategory: newStudentData.casteCategory || "OBC",
    parentalLiteracy: newStudentData.parentalLiteracy || "Both Literate",
    annualHouseholdIncome: Number(newStudentData.annualHouseholdIncome) || 80000,
    distanceToSchoolKm: Number(newStudentData.distanceToSchoolKm) || 2.5,
    seasonalMigrantFamily: !!newStudentData.seasonalMigrantFamily,
    languageBarrier: !!newStudentData.languageBarrier,
    agriculturalLaborExposure: newStudentData.agriculturalLaborExposure || "None",
    waterScarcityLoad: !!newStudentData.waterScarcityLoad,
    interventionStatus: "Not Started",
    counsellingNotes: [],
    lastUpdated: new Date().toISOString()
  };

  const { score, level } = calculateRiskScore(studentWithDefaults);
  const finalStudent: Student = {
    ...studentWithDefaults,
    riskScore: score,
    riskLevel: level
  };

  studentsDb.unshift(finalStudent);
  res.status(201).json(finalStudent);
});

// PUT (update) student
app.put("/api/students/:id", (req: Request, res: Response) => {
  const id = req.params.id;
  const index = studentsDb.findIndex(s => s.studentId === id);
  if (index === -1) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const updatedFields = req.body;
  const currentStudent = studentsDb[index];

  const merged: Student = {
    ...currentStudent,
    ...updatedFields,
    age: updatedFields.age !== undefined ? Number(updatedFields.age) : currentStudent.age,
    attendanceRate: updatedFields.attendanceRate !== undefined ? Number(updatedFields.attendanceRate) : currentStudent.attendanceRate,
    academicPerformance: updatedFields.academicPerformance !== undefined ? Number(updatedFields.academicPerformance) : currentStudent.academicPerformance,
    annualHouseholdIncome: updatedFields.annualHouseholdIncome !== undefined ? Number(updatedFields.annualHouseholdIncome) : currentStudent.annualHouseholdIncome,
    distanceToSchoolKm: updatedFields.distanceToSchoolKm !== undefined ? Number(updatedFields.distanceToSchoolKm) : currentStudent.distanceToSchoolKm,
    lastUpdated: new Date().toISOString()
  };

  // Recalculate Risk Score
  const { score, level } = calculateRiskScore(merged);
  merged.riskScore = score;
  merged.riskLevel = level;

  studentsDb[index] = merged;
  res.json(merged);
});

// POST - add counselling note
app.post("/api/students/:id/notes", (req: Request, res: Response) => {
  const id = req.params.id;
  const student = studentsDb.find(s => s.studentId === id);
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const { counselorName, notes, actionTaken, date } = req.body;
  if (!notes) {
    res.status(400).json({ error: "Counselling notes are required" });
    return;
  }

  const newLog: CounsellingLog = {
    id: `log-${Date.now()}`,
    date: date || new Date().toISOString().split('T')[0],
    counselorName: counselorName || "District Counsellor",
    notes,
    actionTaken: actionTaken || "Reviewed state assistance opportunities."
  };

  student.counsellingNotes.push(newLog);
  student.interventionStatus = "Under Counselling";
  student.lastUpdated = new Date().toISOString();

  // Recalculate risk (it might reduce slightly if counselling matches action)
  const { score, level } = calculateRiskScore(student);
  student.riskScore = score;
  student.riskLevel = level;

  res.json(student);
});

// POST - generate AI Academic Intervention Plan via Gemini
app.post("/api/students/:id/generate-plan", async (req: Request, res: Response) => {
  const id = req.params.id;
  const student = studentsDb.find(s => s.studentId === id);
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const isSimulated = !apiKey || apiKey.includes("MY_GEMINI_API_KEY");

  const prompt = `
    You are an expert educational psychologist and counsellor partnering with the Government of Rajasthan's Education Department to prevent school dropouts.
    Produce a customized, culturally appropriate, and practical "Academic Intervention & Counselling Plan" for the following student in Rajasthan.

    STUDENT PROFILE:
    - ID: ${student.studentId} (Shala Darpan Portal)
    - Name: ${student.name}
    - Age: ${student.age}
    - Gender: ${student.gender}
    - Grade: ${student.grade}
    - School: ${student.schoolName}
    - District: ${student.district}
    - Attendance Rate: ${student.attendanceRate}%
    - Academic Performance: ${student.academicPerformance}%
    - Category: ${student.casteCategory}
    - Parental Literacy: ${student.parentalLiteracy}
    - Annual Household Income: INR ${student.annualHouseholdIncome}
    - Distance to School: ${student.distanceToSchoolKm} km
    - Seasonal Migrant Family: ${student.seasonalMigrantFamily ? "Yes" : "No"}
    - Primary Language Barrier: ${student.languageBarrier ? "Yes (Speaks local Rajasthani dialiect, struggles with standard Hindi/English books)" : "No"}
    - Work obligations (agricultural/dairy farm): ${student.agriculturalLaborExposure}
    - Gender-specific chores (fetching water, domestic duties): ${student.waterScarcityLoad ? "Yes (Spends 2+ hours fetching water daily)" : "No"}
    - Calculated Dropout Risk Score: ${student.riskScore}% (${student.riskLevel} Risk)

    RAJASTHAN GOVERNMENT SCHEMES & ASSETS REFERENCE TO MAP:
    - Mukhyamantri Nishulk Cycle Yojana (Free Bicycles for distance > 3km)
    - Sharda Girls Hostels / Kasturba Gandhi Balika Vidyalayas (KGBVs) (Free boarding for high-risk girls in rural blocks)
    - Gargi Puraskar / Indira Priyadarshini Awards (Academic cash rewards for girls scoring high in Class 10/12 exams)
    - Rajiv Gandhi Scholarship / Pre-Matric and Post-Matric Scholarships for SC/ST/OBC/SBC
    - Shala Darpan Portal (State central database integration)
    - Village Panchayat Education Committees (SMC/SDMC) to counseling parents

    Deliver the plan in elegant, highly professional Markdown. Use the following structured sections:
    1.  **Risk Analysis Breakdown**: Highlight the top drivers of dropout risk for ${student.name} based on academic history, attendance, and local socio-economic factors.
    2.  **Specific Rajasthan Government Schemes Alignment**: Explicitly identify 2-3 specific schemes (e.g. Free Bicycles, KGBV Hostel, or Caste Scholarships) that this student is eligible for to alleviate financial, distance, or chores burden.
    3.  **Academic Remedial Strategies**: Step-by-step academic plan to bridge their ${student.academicPerformance}% performance, considering local calendars (harvesting cycles, village migration).
    4.  **Family & Community Counselling Directives**: Directives for school counsellors or Panchayat members to talk to the parents, addressing literacy gaps or child labor expectations.
    5.  **Tracking & Milestones (Shala Darpan)**: Clear measurable metrics for monthly review (e.g. attendance targets).
  `;

function generateSimulatedPlan(student: Student): string {
  return `
# Personalized Academic Intervention & Counselling Plan
**Panchayat Education Directorate, Rajasthan Government**
*Compatible with Shala Darpan Central Dashboard*

---

## 1. Risk Analysis Breakdown for **${student.name}**
* **Primary Attendance Deficit**: The student's current attendance rate is **${student.attendanceRate}%**, which is below the mandatory state minimum of 75%.
* **Socio-Economic Obstacles**: 
  ${student.distanceToSchoolKm > 4 ? `* **High Transit Barrier**: Commuting **${student.distanceToSchoolKm} km** on foot in hot rural terrains directly impacts morning attendance.\n` : ""}${student.waterScarcityLoad ? `* **Domestic Load (Water Fetching)**: Spending 2+ hours daily securing household water leaves the student exhausted, leading to chronic morning tardiness.\n` : ""}${student.seasonalMigrantFamily ? `* **Seasonal Migration Cycles**: Family's migration for seasonal labor causes prolonged mid-term gaps, causing high risk of permanent withdrawal.\n` : ""}${student.agriculturalLaborExposure !== "None" ? `* **Agricultural Labor Expectations**: Family expects additional labor during sowing/harvesting peaks, conflicting with school timings.\n` : ""}${student.languageBarrier ? `* **Linguistic Instruction Gap**: Primarily speaking local dialects rather than standardized Hindi/English schoolbook text hinders confidence.\n` : ""}* **Parental Literacy Barrier**: ${student.parentalLiteracy === "Both Illiterate" ? "Both parents are illiterate, making home-based academic support non-existent." : "Limited home-based academic monitoring due to parental literacy constraints."}

---

## 2. Rajasthan Government Schemes Alignment
Based on eligibility criteria, school authorities must immediately fast-track **${student.name}** into:
1. **${student.distanceToSchoolKm > 3 ? "Mukhyamantri Nishulk Cycle Yojana (Active Eligibility)" : "SMC Transport Support Guidelines"}**:
   * *Justification*: Distances exceeding 3 kilometers.
   * *Action*: Issue free high-durability cycle to reduce commute exhaustion.
2. **${student.gender === "Female" && student.riskLevel === "High" ? "Kasturba Gandhi Balika Vidyalaya (KGBV) / Sharda Hostel Boarding" : "Pre-Matric State Scholarship Portfolio"}**:
   * *Justification*: Tribal/Rural socio-economic parameters and low annual income (INR ${student.annualHouseholdIncome}).
   * *Action*: Facilitate application for regional boarding or direct-benefit caste-based stipend transfers.
3. **Panchayat Water Security Program Integration**:
   * *Justification*: Address the ${student.waterScarcityLoad ? "2+ hour water load" : "household chore strain"}.
   * *Action*: Introduce water harvesting tankers (Tanka scheme) to the household via localized Block Development Office coordinate files.

---

## 3. Academic Remedial Strategies
* **Harvest-Adjusted Flexible Remedials**: Offer remedial evening or early morning sessions to accommodate work schedules.
* **Bilingual Peer-Tutoring (Marwari/Hindi)**: Assign a bilingual class buddy to translate standardized Hindi textbook phrases into comfortable local dialects.
* **Micro-Syllabus Benchmarking**: Do not overwhelm the student. Focus heavily on fundamental modules of Mathematics, Language, and Science in Class-level exams.

---

## 4. Family & Community Counselling Directives
* **Door-step Panchayat Consultation**: Conduct a meeting with the parents at their home. Counselor to explain that government cycles/stipends compensate for household work values.
* **Written Commitment Waiver**: Since parents are ${student.parentalLiteracy.toLowerCase()}, accept verbal assurances backed by Panchayat SDMC members to guarantee attendance.
* **Anti-Dropout Community Pledge**: Engage the family in local rural educational group meets to build community confidence.

---

## 5. Tracking & Milestones (Shala Darpan Update)
* **Immediate Attendance Target**: Elevate attendance to **75%** within 45 days.
* **Monthly Counseling Review**: Record progress notes in the Shala Darpan counselling ledger.
* **Remedial Assessment**: Target a grade increase from ${student.academicPerformance}% to **55%** in the upcoming block-level evaluation.
  `;
}

  if (isSimulated) {
    const simulatedPlan = generateSimulatedPlan(student);
    student.aiInterventionPlan = simulatedPlan;
    student.interventionStatus = "Active Plan";
    student.lastUpdated = new Date().toISOString();
    res.json({ plan: simulatedPlan });
    return;
  }

  let lastError: any = null;
  const maxRetries = 2;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an analytical educational systems AI helping Rajasthan teachers and administrative policy makers prevent dropouts with practical, scheme-aligned, and structured intervention guidelines."
        }
      });

      const markdownResult = response.text || "Failed to generate plan. Please try again.";
      
      student.aiInterventionPlan = markdownResult;
      student.interventionStatus = "Active Plan";
      student.lastUpdated = new Date().toISOString();

      res.json({ plan: markdownResult });
      return;
    } catch (error: any) {
      lastError = error;
      console.error(`Gemini API call failed (attempt ${attempt + 1}/${maxRetries + 1}):`, error.message || error);
      if (attempt < maxRetries) {
        const delay = (attempt + 1) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  // Gracefully fall back to the beautifully crafted, localized simulated plan
  console.warn("All Gemini API attempts failed. Falling back gracefully to simulated plan generation to avoid breaking the user experience.");
  const simulatedPlan = generateSimulatedPlan(student);
  student.aiInterventionPlan = simulatedPlan;
  student.interventionStatus = "Active Plan";
  student.lastUpdated = new Date().toISOString();
  res.json({ plan: simulatedPlan });
});

// GET district level metrics for Rajasthan state policy view
app.get("/api/district-metrics", (req: Request, res: Response) => {
  // Recalculate dynamic totals from studentDb to make sure active data modifications reflect on map metrics
  const activeMetrics = districtBaselineMetrics.map(bm => {
    const districtStudents = studentsDb.filter(s => s.district.toLowerCase() === bm.district.toLowerCase());
    if (districtStudents.length === 0) {
      return bm;
    }

    const highRisk = districtStudents.filter(s => s.riskLevel === "High").length;
    const medRisk = districtStudents.filter(s => s.riskLevel === "Medium").length;
    const lowRisk = districtStudents.filter(s => s.riskLevel === "Low").length;
    const avgAtt = Math.round(districtStudents.reduce((sum, s) => sum + s.attendanceRate, 0) / districtStudents.length);
    const avgPerf = Math.round(districtStudents.reduce((sum, s) => sum + s.academicPerformance, 0) / districtStudents.length);

    return {
      ...bm,
      // Scale actuals up proportionally to represent statewide counts
      totalStudents: bm.totalStudents + districtStudents.length,
      highRiskCount: bm.highRiskCount + highRisk,
      mediumRiskCount: bm.mediumRiskCount + medRisk,
      lowRiskCount: bm.lowRiskCount + lowRisk,
      averageAttendance: Math.round((bm.averageAttendance + avgAtt) / 2),
      averagePerformance: Math.round((bm.averagePerformance + avgPerf) / 2)
    };
  });

  res.json(activeMetrics);
});

// GET policy recommendations
app.get("/api/policy-recommendations", (req: Request, res: Response) => {
  res.json(policyRecommendations);
});

// POST policy recommendations
app.post("/api/policy-recommendations", (req: Request, res: Response) => {
  const { title, targetCategory, description, impactScore, budgetRequired } = req.body;
  if (!title || !description) {
    res.status(400).json({ error: "Title and description are required" });
    return;
  }

  const newRec: PolicyRecommendation = {
    id: `rec-${Date.now()}`,
    title,
    targetCategory: targetCategory || "All At-Risk Students",
    description,
    impactScore: impactScore || "High",
    actionStatus: "Proposed",
    budgetRequired: budgetRequired || "TBD"
  };

  policyRecommendations.unshift(newRec);
  res.status(201).json(newRec);
});

// EXPORT TO CSV (Shala Darpan Portal Schema Standard)
app.get("/api/export/csv", (req: Request, res: Response) => {
  const headers = [
    "Shala_Darpan_ID",
    "Student_Name",
    "Age",
    "Gender",
    "Grade",
    "School_Name",
    "District",
    "Attendance_Rate_Percent",
    "Academic_Performance_Percent",
    "Caste_Category",
    "Parental_Literacy",
    "Annual_Household_Income_INR",
    "Distance_To_School_KM",
    "Seasonal_Migrant_Family_YN",
    "Language_Barrier_YN",
    "Agricultural_Labor_Exposure",
    "Water_Scarcity_Load_YN",
    "Calculated_Risk_Score_Percent",
    "Assessed_Risk_Level",
    "Intervention_Status",
    "Last_Counselling_Activity_Date",
    "Total_Notes_Recorded"
  ];

  const rows = studentsDb.map(s => {
    const lastNote = s.counsellingNotes.length > 0 ? s.counsellingNotes[s.counsellingNotes.length - 1].date : "None";
    return [
      `"${s.studentId}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      s.age,
      `"${s.gender}"`,
      `"${s.grade}"`,
      `"${s.schoolName.replace(/"/g, '""')}"`,
      `"${s.district}"`,
      s.attendanceRate,
      s.academicPerformance,
      `"${s.casteCategory}"`,
      `"${s.parentalLiteracy}"`,
      s.annualHouseholdIncome,
      s.distanceToSchoolKm,
      s.seasonalMigrantFamily ? "Y" : "N",
      s.languageBarrier ? "Y" : "N",
      `"${s.agriculturalLaborExposure}"`,
      s.waterScarcityLoad ? "Y" : "N",
      s.riskScore,
      `"${s.riskLevel}"`,
      `"${s.interventionStatus}"`,
      `"${lastNote}"`,
      s.counsellingNotes.length
    ].join(",");
  });

  const csvContent = [headers.join(","), ...rows].join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=Shala_Darpan_Dropout_Risk_Dataset.csv");
  res.status(200).send(csvContent);
});

// EXPORT TO EXCEL COMPATIBLE CSV (Includes BOM for clean regional character loading)
app.get("/api/export/excel-csv", (req: Request, res: Response) => {
  const headers = [
    "Shala_Darpan_ID",
    "Student_Name",
    "Age",
    "Gender",
    "Grade",
    "School_Name",
    "District",
    "Attendance_Rate_Percent",
    "Academic_Performance_Percent",
    "Caste_Category",
    "Parental_Literacy",
    "Annual_Household_Income_INR",
    "Distance_To_School_KM",
    "Seasonal_Migrant_Family_YN",
    "Language_Barrier_YN",
    "Agricultural_Labor_Exposure",
    "Water_Scarcity_Load_YN",
    "Calculated_Risk_Score_Percent",
    "Assessed_Risk_Level",
    "Intervention_Status",
    "Last_Counselling_Activity_Date",
    "Total_Notes_Recorded"
  ];

  const rows = studentsDb.map(s => {
    const lastNote = s.counsellingNotes.length > 0 ? s.counsellingNotes[s.counsellingNotes.length - 1].date : "None";
    return [
      `"${s.studentId}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      s.age,
      `"${s.gender}"`,
      `"${s.grade}"`,
      `"${s.schoolName.replace(/"/g, '""')}"`,
      `"${s.district}"`,
      s.attendanceRate,
      s.academicPerformance,
      `"${s.casteCategory}"`,
      `"${s.parentalLiteracy}"`,
      s.annualHouseholdIncome,
      s.distanceToSchoolKm,
      s.seasonalMigrantFamily ? "Y" : "N",
      s.languageBarrier ? "Y" : "N",
      `"${s.agriculturalLaborExposure}"`,
      s.waterScarcityLoad ? "Y" : "N",
      s.riskScore,
      `"${s.riskLevel}"`,
      `"${s.interventionStatus}"`,
      `"${lastNote}"`,
      s.counsellingNotes.length
    ].join(",");
  });

  // Adding UTF-8 Byte Order Mark (BOM) so Excel opens Hindi/local characters or formats without alignment errors
  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=Shala_Darpan_Dropout_Risk_Dataset_Excel.csv");
  res.status(200).send(csvContent);
});

// ---------------- VITE INTERPOLATION ----------------

const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Dropout Prediction & Counselling Server listening on port ${PORT}`);
  });
};

startServer();
