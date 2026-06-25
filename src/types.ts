export type RiskLevel = "High" | "Medium" | "Low";
export type InterventionStatus = "Not Started" | "Under Counselling" | "Active Plan" | "Resolved";

export interface CounsellingLog {
  id: string;
  date: string;
  counselorName: string;
  notes: string;
  actionTaken: string;
}

export interface Student {
  studentId: string; // Compatible with Shala Darpan ID format
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  grade: "Class 9" | "Class 10" | "Class 11" | "Class 12";
  schoolName: string;
  district: string;
  attendanceRate: number; // Percentage (0-100)
  academicPerformance: number; // Percentage (0-100)
  
  // Socio-economic indicators (Rajasthan context)
  casteCategory: "General" | "OBC" | "SC" | "ST" | "SBC";
  parentalLiteracy: "Both Literate" | "Mother Illiterate Only" | "Father Illiterate Only" | "Both Illiterate";
  annualHouseholdIncome: number; // In INR
  distanceToSchoolKm: number; // Distance in KM
  seasonalMigrantFamily: boolean; // Families moving for brick kilns or crop harvesting
  languageBarrier: boolean; // Mainly speaking local Marwari/Dhundhari/etc. and struggling with curriculum Hindi/English
  agriculturalLaborExposure: "High" | "Medium" | "None"; // Work on family farm during harvest
  waterScarcityLoad: boolean; // Spends hours daily fetching water (common rural Rajasthan chore for girls)

  // Risk & Interventions
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  interventionStatus: InterventionStatus;
  counsellingNotes: CounsellingLog[];
  aiInterventionPlan?: string; // AI generated text
  lastUpdated: string;
}

export interface DistrictMetric {
  district: string;
  totalStudents: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  averageAttendance: number;
  averagePerformance: number;
  dropoutRatePercentage: number; // Historical background reference
}

export interface PolicyRecommendation {
  id: string;
  title: string;
  targetCategory: string;
  description: string;
  impactScore: "High" | "Medium";
  actionStatus: "Proposed" | "Approved" | "Implemented";
  budgetRequired: string;
}
