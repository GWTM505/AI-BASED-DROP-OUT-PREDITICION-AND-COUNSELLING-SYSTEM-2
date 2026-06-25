import React, { useState, useEffect } from "react";
import { 
  Users, 
  GraduationCap, 
  BookOpen, 
  AlertTriangle, 
  MapPin, 
  Sliders, 
  FileSpreadsheet, 
  Download, 
  Plus, 
  Search, 
  Filter, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  Clock, 
  HelpCircle, 
  ArrowRight, 
  TrendingUp, 
  IndianRupee, 
  Compass, 
  Building2, 
  Activity, 
  ChevronRight,
  Database,
  Bike,
  Home,
  BookMarked,
  Layers
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line,
  AreaChart,
  Area
} from "recharts";
import ReactMarkdown from "react-markdown";
import { Student, CounsellingLog, DistrictMetric, PolicyRecommendation, RiskLevel, InterventionStatus } from "./types";

export default function App() {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"admin" | "policy" | "portability">("admin");

  // Global State
  const [students, setStudents] = useState<Student[]>([]);
  const [districts, setDistricts] = useState<DistrictMetric[]>([]);
  const [policies, setPolicies] = useState<PolicyRecommendation[]>([]);
  
  // Loading & Error States
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingDistricts, setLoadingDistricts] = useState(true);
  const [loadingPolicies, setLoadingPolicies] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Admin Portal States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedGrade, setSelectedGrade] = useState("All");
  const [selectedRisk, setSelectedRisk] = useState("All");
  const [selectedGender, setSelectedGender] = useState("All");
  const [selectedCaste, setSelectedCaste] = useState("All");

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [aiLoadingStage, setAiLoadingStage] = useState<string | null>(null);

  // Counselor Notes Form State
  const [notesForm, setNotesForm] = useState({
    counselorName: "Sh. Govind Singh (Panchayat Counsellor)",
    notes: "",
    actionTaken: ""
  });

  // Policy Builder Form State
  const [policyForm, setPolicyForm] = useState({
    title: "",
    targetCategory: "High Transit / Girls",
    description: "",
    impactScore: "High" as "High" | "Medium",
    budgetRequired: ""
  });

  // New Student Form State
  const [newStudent, setNewStudent] = useState({
    name: "",
    age: 14,
    gender: "Female" as "Male" | "Female" | "Other",
    grade: "Class 9" as "Class 9" | "Class 10" | "Class 11" | "Class 12",
    schoolName: "",
    district: "Barmer",
    attendanceRate: 85,
    academicPerformance: 72,
    casteCategory: "OBC" as "ST" | "SC" | "OBC" | "General" | "SBC",
    parentalLiteracy: "Both Literate" as "Both Literate" | "Mother Illiterate Only" | "Father Illiterate Only" | "Both Illiterate",
    annualHouseholdIncome: 75000,
    distanceToSchoolKm: 2.5,
    seasonalMigrantFamily: false,
    languageBarrier: false,
    agriculturalLaborExposure: "None" as "High" | "Medium" | "None",
    waterScarcityLoad: false
  });

  // Fetch initial datasets
  useEffect(() => {
    fetchStudents();
    fetchDistricts();
    fetchPolicies();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoadingStudents(true);
      const res = await fetch("/api/students");
      if (!res.ok) throw new Error("Failed to load students database");
      const data = await res.json();
      setStudents(data);
      // Auto select first student for full desktop layout overview if available
      if (data.length > 0 && !selectedStudent) {
        setSelectedStudent(data[0]);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingStudents(false);
    }
  };

  const fetchDistricts = async () => {
    try {
      setLoadingDistricts(true);
      const res = await fetch("/api/district-metrics");
      if (!res.ok) throw new Error("Failed to load district metrics");
      const data = await res.json();
      setDistricts(data);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingDistricts(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      setLoadingPolicies(true);
      const res = await fetch("/api/policy-recommendations");
      if (!res.ok) throw new Error("Failed to load policy initiatives");
      const data = await res.json();
      setPolicies(data);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingPolicies(false);
    }
  };

  // Add notes log to selected student
  const handleAddNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !notesForm.notes) return;

    try {
      const res = await fetch(`/api/students/${selectedStudent.studentId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notesForm)
      });
      if (!res.ok) throw new Error("Failed to save counselling note");
      const updatedStudent = await res.json();
      
      // Update local state
      setStudents(students.map(s => s.studentId === updatedStudent.studentId ? updatedStudent : s));
      setSelectedStudent(updatedStudent);
      setNotesForm({ ...notesForm, notes: "", actionTaken: "" });
      fetchDistricts(); // Recalculate district stats
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Run Real-Time Sliders Simulation on Student Card (PUT update)
  const handleSimulatorChange = async (fields: Partial<Student>) => {
    if (!selectedStudent) return;
    const optimistic = { ...selectedStudent, ...fields };
    
    // Optimistic UI updates
    setSelectedStudent(optimistic);
    setStudents(students.map(s => s.studentId === optimistic.studentId ? optimistic : s));

    try {
      const res = await fetch(`/api/students/${selectedStudent.studentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields)
      });
      if (!res.ok) throw new Error("Simulator sync failed");
      const saved = await res.json();
      setSelectedStudent(saved);
      setStudents(students.map(s => s.studentId === saved.studentId ? saved : s));
      fetchDistricts(); // Recalculate state-level metrics dynamically!
    } catch (err: any) {
      console.error(err.message);
    }
  };

  // Create new policy recommendation
  const handleAddPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyForm.title || !policyForm.description) return;

    try {
      const res = await fetch("/api/policy-recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(policyForm)
      });
      if (!res.ok) throw new Error("Failed to post policy recommendation");
      const newPolicy = await res.json();
      setPolicies([newPolicy, ...policies]);
      setPolicyForm({
        title: "",
        targetCategory: "High Transit / Girls",
        description: "",
        impactScore: "High",
        budgetRequired: ""
      });
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Create new student
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStudent)
      });
      if (!res.ok) throw new Error("Failed to save student profile");
      const created = await res.json();
      setStudents([created, ...students]);
      setSelectedStudent(created);
      setShowAddModal(false);
      
      // Reset form defaults
      setNewStudent({
        name: "",
        age: 14,
        gender: "Female",
        grade: "Class 9",
        schoolName: "",
        district: "Barmer",
        attendanceRate: 85,
        academicPerformance: 72,
        casteCategory: "OBC",
        parentalLiteracy: "Both Literate",
        annualHouseholdIncome: 75000,
        distanceToSchoolKm: 2.5,
        seasonalMigrantFamily: false,
        languageBarrier: false,
        agriculturalLaborExposure: "None",
        waterScarcityLoad: false
      });
      
      fetchDistricts(); // Recalculate district statistics
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Generate Personalized AI Plan with custom staged loader messages
  const handleGenerateAiPlan = async () => {
    if (!selectedStudent) return;

    const stages = [
      "Accessing Shala Darpan institutional database...",
      "Parsing socio-economic drivers & family factors...",
      "Mapping transport distance & tribal language barriers...",
      "Matching regional Rajasthan Government scholarship programs...",
      "Formulating harvest-flexible remedial tutoring schedule...",
      "Assembling school counsellor community home-visit directives..."
    ];

    let currentStage = 0;
    setAiLoadingStage(stages[currentStage]);
    
    // Cycle through stages for immersive UX
    const loaderInterval = setInterval(() => {
      currentStage++;
      if (currentStage < stages.length) {
        setAiLoadingStage(stages[currentStage]);
      }
    }, 2200);

    try {
      const res = await fetch(`/api/students/${selectedStudent.studentId}/generate-plan`, {
        method: "POST"
      });
      clearInterval(loaderInterval);
      if (!res.ok) throw new Error("Gemini AI API experienced a brief timeout. Please retry.");
      const data = await res.json();
      
      // Update local states
      const updatedStudent = { ...selectedStudent, aiInterventionPlan: data.plan, interventionStatus: "Active Plan" as InterventionStatus };
      setSelectedStudent(updatedStudent);
      setStudents(students.map(s => s.studentId === selectedStudent.studentId ? updatedStudent : s));
    } catch (err: any) {
      alert(err.message);
    } finally {
      clearInterval(loaderInterval);
      setAiLoadingStage(null);
    }
  };

  // Filtering Logic
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          student.schoolName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDistrict = selectedDistrict === "All" || student.district === selectedDistrict;
    const matchesGrade = selectedGrade === "All" || student.grade === selectedGrade;
    const matchesRisk = selectedRisk === "All" || student.riskLevel === selectedRisk;
    const matchesGender = selectedGender === "All" || student.gender === selectedGender;
    const matchesCaste = selectedCaste === "All" || student.casteCategory === selectedCaste;

    return matchesSearch && matchesDistrict && matchesGrade && matchesRisk && matchesGender && matchesCaste;
  });

  // Statewide Aggregates
  const statsTotalStudents = students.length;
  const statsHighRisk = students.filter(s => s.riskLevel === "High").length;
  const statsMedRisk = students.filter(s => s.riskLevel === "Medium").length;
  const statsLowRisk = students.filter(s => s.riskLevel === "Low").length;
  const statsIntervened = students.filter(s => s.interventionStatus !== "Not Started").length;
  const avgAttendanceState = Math.round(students.reduce((acc, s) => acc + s.attendanceRate, 0) / (students.length || 1));

  // Risk Drivers for Policy Chart
  const riskDriversData = [
    { name: "Transit >5KM", count: students.filter(s => s.distanceToSchoolKm > 5).length, fill: "#e07a5f" },
    { name: "Language Gap", count: students.filter(s => s.languageBarrier).length, fill: "#3d5a80" },
    { name: "Water Chore Burden", count: students.filter(s => s.gender === "Female" && s.waterScarcityLoad).length, fill: "#2a9d8f" },
    { name: "Seasonal Migrant", count: students.filter(s => s.seasonalMigrantFamily).length, fill: "#f4a261" },
    { name: "Harvest Labor Load", count: students.filter(s => s.agriculturalLaborExposure === "High").length, fill: "#e76f51" },
    { name: "Illiterate Parents", count: students.filter(s => s.parentalLiteracy === "Both Illiterate").length, fill: "#9a7aa0" }
  ];

  // Pie Chart Data for state risk
  const stateRiskPieData = [
    { name: "High Risk", value: statsHighRisk, color: "#ef4444" },
    { name: "Medium Risk", value: statsMedRisk, color: "#f97316" },
    { name: "Low Risk", value: statsLowRisk, color: "#22c55e" }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-orange-100">
      
      {/* 1. Header & Institutional Partnerships - Bento Styled White Navigation */}
      <header id="main-header" className="bg-white border-b border-slate-200 relative overflow-hidden shadow-sm">
        {/* Subtle decorative color blocks representing Rajasthan's rich culture */}
        <div className="absolute top-0 left-0 right-0 h-1 flex">
          <div className="h-full flex-1 bg-orange-600"></div>
          <div className="h-full flex-1 bg-orange-500"></div>
          <div className="h-full flex-1 bg-red-500"></div>
          <div className="h-full flex-1 bg-teal-500"></div>
          <div className="h-full flex-1 bg-sky-500"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-0">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
            
            {/* Logo and Titles */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 bg-orange-600 rounded-xl flex items-center justify-center text-white font-bold shadow-md shadow-orange-600/20 flex-shrink-0">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                  <span className="px-2.5 py-0.5 text-[9px] font-bold tracking-wider uppercase bg-orange-50 text-orange-700 border border-orange-100 rounded-full font-mono">
                    Govt. of Rajasthan Integration
                  </span>
                  <span className="px-2 py-0.5 text-[9px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-100 rounded-full font-mono">
                    Shala Darpan Live
                  </span>
                </div>
                <h1 className="text-lg sm:text-xl font-bold font-display tracking-tight text-slate-900 flex items-center gap-2 leading-none">
                  Sashakt Rajasthan
                </h1>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5 max-w-2xl">
                  AI Dropout Prediction & Counselling System
                </p>
              </div>
            </div>

            {/* Partnerships Seals & State Integration Badge */}
            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
              <div className="flex items-center gap-2 bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100">
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                <span className="text-[11px] font-semibold text-orange-800 italic">Statewide Policy Integration Active</span>
              </div>
              
              <div className="hidden sm:flex items-center gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl">
                <div className="text-right">
                  <span className="block text-[9px] text-slate-400 font-mono leading-none">PARTNERSHIP</span>
                  <span className="block text-[11px] font-bold text-slate-700">RSEC & Panchayats</span>
                </div>
                <div className="h-6 w-[1px] bg-slate-200"></div>
                <div className="flex gap-1.5">
                  <div className="h-7 w-7 rounded-lg bg-orange-100/50 border border-orange-200 flex items-center justify-center text-[9px] font-black text-orange-700">
                    RSEC
                  </div>
                  <div className="h-7 w-7 rounded-lg bg-teal-100/50 border border-teal-200 flex items-center justify-center text-[9px] font-black text-teal-700">
                    SDMC
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Tab Navigation - Flat clean bento active styles */}
          <div className="flex gap-6 border-t border-slate-100">
            <button
              id="tab-admin"
              onClick={() => setActiveTab("admin")}
              className={`flex items-center gap-1.5 py-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === "admin"
                  ? "border-orange-600 text-slate-900 font-display"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Sliders className="h-3.5 w-3.5 text-orange-600" />
              School Admin Dashboard
            </button>
            <button
              id="tab-policy"
              onClick={() => setActiveTab("policy")}
              className={`flex items-center gap-1.5 py-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === "policy"
                  ? "border-orange-600 text-slate-900 font-display"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5 text-orange-600" />
              State Policy Maker Analytics
            </button>
            <button
              id="tab-portability"
              onClick={() => setActiveTab("portability")}
              className={`flex items-center gap-1.5 py-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === "portability"
                  ? "border-orange-600 text-slate-900 font-display"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Database className="h-3.5 w-3.5 text-orange-600" />
              Data Portability Hub (CSV/Excel)
            </button>
          </div>

        </div>
      </header>

      {/* 2. Main Content Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Error Notification Alert */}
        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-2xl flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 mt-0.5 text-red-500" />
            <div>
              <p className="font-semibold text-sm">System Connection Issue</p>
              <p className="text-xs">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* ======================= TAB 1: SCHOOL ADMIN DASHBOARD ======================= */}
        {activeTab === "admin" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Student Filter & Registry List (Span 5) */}
            <section className="lg:col-span-5 flex flex-col gap-4">
              
              {/* Header inside admin with Search & Add student button */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold font-display text-slate-900 flex items-center gap-2">
                    <Users className="h-4 w-4 text-orange-600" />
                    At-Risk Student Registry
                  </h2>
                  <button 
                    id="btn-add-student"
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-1.5 bg-orange-600 text-white hover:bg-orange-700 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm shadow-orange-600/10 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Register At-Risk Student
                  </button>
                </div>

                {/* Live Count */}
                <div className="text-[11px] text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 flex justify-between font-mono">
                  <span>Filtered: {filteredStudents.length} of {students.length} Students</span>
                  <span className="text-orange-700 font-bold">{filteredStudents.filter(s => s.riskLevel === 'High').length} High Risk</span>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="search-input"
                    type="text"
                    placeholder="Search by student name, ID or institution..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all"
                  />
                </div>

                {/* Advanced Multi-Filters Grid */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">DISTRICT</label>
                    <select
                      id="filter-district"
                      value={selectedDistrict}
                      onChange={(e) => setSelectedDistrict(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[10px] focus:bg-white focus:outline-none"
                    >
                      <option value="All">All Districts</option>
                      <option value="Barmer">Barmer</option>
                      <option value="Jaisalmer">Jaisalmer</option>
                      <option value="Udaipur">Udaipur</option>
                      <option value="Karauli">Karauli</option>
                      <option value="Banswara">Banswara</option>
                      <option value="Jodhpur">Jodhpur</option>
                      <option value="Jaipur">Jaipur</option>
                      <option value="Tonk">Tonk</option>
                      <option value="Sirohi">Sirohi</option>
                      <option value="Kota">Kota</option>
                      <option value="Ajmer">Ajmer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">RISK LEVEL</label>
                    <select
                      id="filter-risk"
                      value={selectedRisk}
                      onChange={(e) => setSelectedRisk(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[10px] focus:bg-white focus:outline-none"
                    >
                      <option value="All">All Risks</option>
                      <option value="High">High Risk (&gt;=65%)</option>
                      <option value="Medium">Medium Risk (40-64%)</option>
                      <option value="Low">Low Risk (&lt;40%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">GRADE LEVEL</label>
                    <select
                      id="filter-grade"
                      value={selectedGrade}
                      onChange={(e) => setSelectedGrade(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[10px] focus:bg-white focus:outline-none"
                    >
                      <option value="All">All Grades</option>
                      <option value="Class 9">Class 9</option>
                      <option value="Class 10">Class 10</option>
                      <option value="Class 11">Class 11</option>
                      <option value="Class 12">Class 12</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">CASTE CATEGORY</label>
                    <select
                      id="filter-caste"
                      value={selectedCaste}
                      onChange={(e) => setSelectedCaste(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[10px] focus:bg-white focus:outline-none"
                    >
                      <option value="All">All Castes</option>
                      <option value="General">General</option>
                      <option value="OBC">OBC</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                      <option value="SBC">SBC</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Student Cards Loop */}
              <div className="flex-grow overflow-y-auto max-h-[580px] pr-1 flex flex-col gap-3">
                {loadingStudents ? (
                  <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-orange-600 border-t-transparent mb-2"></div>
                    <p className="text-xs text-slate-500">Querying central Shala Darpan database...</p>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl">
                    <HelpCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No Student Matches</p>
                    <p className="text-xs text-slate-500">Try adjusting the filter sliders or district specifications.</p>
                  </div>
                ) : (
                  filteredStudents.map((student) => {
                     const isSelected = selectedStudent?.studentId === student.studentId;
                     
                     // Risk Badge Color selection
                     const riskColor = 
                       student.riskLevel === "High" ? "bg-red-50 text-red-700 border-red-200" :
                       student.riskLevel === "Medium" ? "bg-orange-50 text-orange-700 border-orange-200" : 
                       "bg-green-50 text-green-700 border-green-200";
 
                     const riskBarColor = 
                       student.riskLevel === "High" ? "bg-red-500" :
                       student.riskLevel === "Medium" ? "bg-orange-500" : 
                       "bg-green-500";
 
                     return (
                       <div
                         key={student.studentId}
                         id={`student-card-${student.studentId}`}
                         onClick={() => setSelectedStudent(student)}
                         className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-left relative ${
                           isSelected 
                             ? "bg-orange-50/30 border-orange-500 shadow-sm ring-1 ring-orange-500/20" 
                             : "bg-white border-slate-200 hover:border-slate-300 shadow-sm"
                         }`}
                       >
                         {/* Selected Indicator Pill */}
                         {isSelected && (
                           <div className="absolute right-3 top-3 h-2 w-2 rounded-full bg-orange-500"></div>
                         )}
 
                         <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <span className="mono-text text-[9px] px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 border border-slate-200/50 font-medium">
                              {student.studentId}
                            </span>
                            <h3 className="font-bold text-sm text-slate-900 mt-1">{student.name}</h3>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              <span>{student.district}</span>
                              <span className="text-slate-300">•</span>
                              <span>{student.grade}</span>
                            </div>
                          </div>

                          <div className={`px-2 py-0.5 rounded text-[10px] font-bold border ${riskColor}`}>
                            {student.riskLevel} Risk ({student.riskScore}%)
                          </div>
                        </div>

                        {/* Visual score bar */}
                        <div className="w-full bg-slate-100 h-1.5 rounded-full mb-3 overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${riskBarColor}`}
                            style={{ width: `${student.riskScore}%` }}
                          ></div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-100 pt-2 text-slate-600">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">Attendance</span>
                            <span className={`font-semibold ${student.attendanceRate < 75 ? "text-red-600" : "text-slate-800"}`}>
                              {student.attendanceRate}%
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-medium">Academic Perf.</span>
                            <span className={`font-semibold ${student.academicPerformance < 50 ? "text-red-600" : "text-slate-800"}`}>
                              {student.academicPerformance}%
                            </span>
                          </div>
                        </div>

                        {/* Tags list for socio economic factors */}
                        <div className="flex flex-wrap gap-1 mt-2.5">
                          {student.distanceToSchoolKm > 5 && (
                            <span className="text-[9px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded border border-sky-100">
                              Transit ({student.distanceToSchoolKm}km)
                            </span>
                          )}
                          {student.languageBarrier && (
                            <span className="text-[9px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-100">
                              Language Gap
                            </span>
                          )}
                          {student.gender === "Female" && student.waterScarcityLoad && (
                            <span className="text-[9px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded border border-teal-100">
                              Water Load
                            </span>
                          )}
                          {student.seasonalMigrantFamily && (
                            <span className="text-[9px] bg-yellow-50 text-yellow-700 px-1.5 py-0.5 rounded border border-yellow-100">
                              Migrant Family
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[10px] border-t border-dashed border-slate-100 pt-2">
                          <span className="text-slate-400">Status:</span>
                          <span className={`font-semibold flex items-center gap-1 ${
                            student.interventionStatus === "Resolved" ? "text-green-600" :
                            student.interventionStatus === "Active Plan" ? "text-blue-600 animate-pulse" :
                            student.interventionStatus === "Under Counselling" ? "text-orange-600" : "text-slate-500"
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              student.interventionStatus === "Resolved" ? "bg-green-500" :
                              student.interventionStatus === "Active Plan" ? "bg-blue-500" :
                              student.interventionStatus === "Under Counselling" ? "bg-orange-500" : "bg-slate-400"
                            }`}></span>
                            {student.interventionStatus}
                          </span>
                        </div>

                      </div>
                    );
                  })
                )}
              </div>

            </section>

            {/* Right Column: Interactive Student Detail, Sliders, Logs & AI Generator (Span 7) */}
            <section className="lg:col-span-7">
              {selectedStudent ? (
                <div id="student-detail-panel" className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden text-left">
                  
                  {/* Top Profile Strip */}
                  <div className="bg-slate-900 text-white p-6 border-b border-slate-800 rounded-t-[22px]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="mono-text text-[10px] bg-slate-800 text-orange-400 px-2 py-0.5 rounded-lg border border-slate-700 font-bold">
                            Shala Darpan: {selectedStudent.studentId}
                          </span>
                          <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-lg border border-slate-700">
                            {selectedStudent.grade}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold font-display text-white">{selectedStudent.name}</h2>
                        <p className="text-xs text-slate-300 mt-1 font-sans">{selectedStudent.schoolName}</p>
                      </div>

                      <div className="text-left sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                        <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">ASSESSED RISK SCORE</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-2xl sm:text-3xl font-black font-display ${
                            selectedStudent.riskLevel === "High" ? "text-red-400" :
                            selectedStudent.riskLevel === "Medium" ? "text-orange-400" : "text-green-400"
                          }`}>
                            {selectedStudent.riskScore}%
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            selectedStudent.riskLevel === "High" ? "bg-red-950/55 text-red-300 border-red-800/40" :
                            selectedStudent.riskLevel === "Medium" ? "bg-orange-950/55 text-orange-300 border-orange-800/40" :
                            "bg-green-950/55 text-green-300 border-green-800/40"
                          }`}>
                            {selectedStudent.riskLevel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Body Content - Grid of Sections */}
                  <div className="p-6 flex flex-col gap-6">

                    {/* Section: Academic Sliders & Socio-Economic Matrix (Bento Rows) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      
                      {/* Left Block: Interactive Threat Simulator */}
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="text-xs font-bold uppercase text-slate-700 tracking-wider flex items-center gap-1.5 mb-3">
                          <Sliders className="h-3.5 w-3.5 text-orange-600" />
                          Risk Variable Simulator
                        </h3>
                        <p className="text-[10px] text-slate-500 mb-4 font-sans leading-relaxed">
                          Adjust indicators in real-time. The weighted algorithm recalculates and syncs with district baseline forecasts immediately.
                        </p>

                        <div className="flex flex-col gap-4">
                          {/* Attendance Slider */}
                          <div>
                            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                              <span>Attendance Rate</span>
                              <span className={selectedStudent.attendanceRate < 75 ? "text-red-600 font-bold" : "text-slate-800 font-bold"}>
                                {selectedStudent.attendanceRate}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={selectedStudent.attendanceRate}
                              onChange={(e) => handleSimulatorChange({ attendanceRate: Number(e.target.value) })}
                              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-600"
                            />
                            <div className="flex justify-between text-[8px] text-slate-400 mt-0.5 font-mono">
                              <span>0%</span>
                              <span className="text-red-500 font-medium">Critical (75%)</span>
                              <span>100%</span>
                            </div>
                          </div>

                          {/* Academic GPA Slider */}
                          <div>
                            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                              <span>Academic Grade Performance</span>
                              <span className={selectedStudent.academicPerformance < 50 ? "text-red-600 font-bold" : "text-slate-800 font-bold"}>
                                {selectedStudent.academicPerformance}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={selectedStudent.academicPerformance}
                              onChange={(e) => handleSimulatorChange({ academicPerformance: Number(e.target.value) })}
                              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-600"
                            />
                            <div className="flex justify-between text-[8px] text-slate-400 mt-0.5 font-mono">
                              <span>0%</span>
                              <span className="text-red-500 font-medium">Passing (45%)</span>
                              <span>100%</span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Socio Economic Toggle Checkboxes */}
                        <div className="mt-4 border-t border-slate-150 pt-3 flex flex-col gap-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Socio-Economic Variables</label>
                          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 mt-1">
                            <label className="flex items-center gap-1.5 p-1.5 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/50 cursor-pointer transition-colors">
                              <input 
                                type="checkbox"
                                checked={selectedStudent.waterScarcityLoad}
                                onChange={(e) => handleSimulatorChange({ waterScarcityLoad: e.target.checked })}
                                className="accent-orange-600"
                              />
                              <span>Water Fetch Load</span>
                            </label>
                            <label className="flex items-center gap-1.5 p-1.5 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/50 cursor-pointer transition-colors">
                              <input 
                                type="checkbox"
                                checked={selectedStudent.languageBarrier}
                                onChange={(e) => handleSimulatorChange({ languageBarrier: e.target.checked })}
                                className="accent-orange-600"
                              />
                              <span>Language Barrier</span>
                            </label>
                            <label className="flex items-center gap-1.5 p-1.5 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/50 cursor-pointer transition-colors">
                              <input 
                                type="checkbox"
                                checked={selectedStudent.seasonalMigrantFamily}
                                onChange={(e) => handleSimulatorChange({ seasonalMigrantFamily: e.target.checked })}
                                className="accent-orange-600"
                              />
                              <span>Seasonal Migrant</span>
                            </label>
                            <label className="flex items-center gap-1.5 p-1.5 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/50 cursor-pointer transition-colors">
                              <input 
                                type="checkbox"
                                checked={selectedStudent.distanceToSchoolKm > 4}
                                onChange={(e) => handleSimulatorChange({ distanceToSchoolKm: e.target.checked ? 6.5 : 2.0 })}
                                className="accent-orange-600"
                              />
                              <span>Transit Dist &gt;5KM</span>
                            </label>
                          </div>
                        </div>

                      </div>

                      {/* Right Block: Personal Background Info */}
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                        <div>
                          <h3 className="text-xs font-bold uppercase text-slate-700 tracking-wider flex items-center gap-1.5 mb-3">
                            <Compass className="h-3.5 w-3.5 text-orange-600" />
                            Socio-Economic Profile
                          </h3>
                          
                          <div className="space-y-2.5 text-xs text-slate-700">
                            <div className="flex justify-between border-b border-slate-100 pb-1.5">
                              <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Caste Category</span>
                              <span className="font-semibold text-slate-800">{selectedStudent.casteCategory}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-100 pb-1.5">
                              <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Parental Literacy</span>
                              <span className="font-semibold text-slate-800">{selectedStudent.parentalLiteracy}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-100 pb-1.5">
                              <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Annual Household Income</span>
                              <span className="font-semibold text-slate-800 flex items-center gap-0.5">
                                <IndianRupee className="h-3 w-3" />
                                {selectedStudent.annualHouseholdIncome.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between border-b border-slate-100 pb-1.5">
                              <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Distance from School</span>
                              <span className="font-semibold text-slate-800">{selectedStudent.distanceToSchoolKm} KM</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-100 pb-1.5">
                              <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Agricultural Labor Role</span>
                              <span className="font-semibold text-slate-800">{selectedStudent.agriculturalLaborExposure} Exposure</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 p-3 bg-slate-50 rounded-xl text-[10px] text-slate-500 leading-normal border border-slate-150 font-sans">
                          <strong className="text-slate-700">Local Panchayat Status:</strong> All welfare incentives, textbooks, and schemes are managed by Panchayat SDMC committee under state school directors.
                        </div>

                      </div>

                    </div>

                    {/* Section: AI Academic Intervention Engine (Gemini) */}
                    <div className="bg-orange-50/25 border border-orange-100 rounded-2xl p-5 relative overflow-hidden shadow-sm">
                      
                      <div className="absolute right-4 top-4 opacity-10 pointer-events-none">
                        <Sparkles className="h-16 w-16 text-orange-700" />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 font-display flex items-center gap-1.5">
                            <Sparkles className="h-4 w-4 text-orange-600 animate-pulse" />
                            AI Academic Intervention Plan Generator
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5 max-w-xl">
                            Run high-dimensional diagnostics on {selectedStudent.name}&apos;s profile to formulate a personalized educational remedial map. Integrates directly with standard schemes (Bicycles, Hostels, stipends) of the Rajasthan Education Department.
                          </p>
                        </div>

                        {!selectedStudent.aiInterventionPlan && !aiLoadingStage && (
                          <button
                            id="btn-generate-ai"
                            onClick={handleGenerateAiPlan}
                            className="bg-orange-600 text-white hover:bg-orange-700 font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-orange-600/10 cursor-pointer flex-shrink-0"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Generate AI Plan
                          </button>
                        )}
                      </div>

                      {/* AI Loading State */}
                      {aiLoadingStage && (
                        <div className="bg-white/80 p-8 rounded-xl border border-orange-100 text-center flex flex-col items-center justify-center min-h-[160px]">
                          <div className="relative mb-3">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent"></div>
                            <Sparkles className="absolute inset-0 m-auto h-5 w-5 text-orange-600 animate-pulse" />
                          </div>
                          <p className="text-xs font-semibold text-orange-800">{aiLoadingStage}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-1">Contacting server-side Gemini 3.5 model...</p>
                        </div>
                      )}

                      {/* AI Plan Output Display */}
                      {selectedStudent.aiInterventionPlan && !aiLoadingStage && (
                        <div className="bg-white border border-orange-100 rounded-xl shadow-sm overflow-hidden">
                          <div className="bg-orange-50/50 border-b border-orange-100 px-4 py-2.5 flex items-center justify-between text-xs">
                            <span className="font-bold text-orange-800 flex items-center gap-1">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              Custom Intervention Plan Ready
                            </span>
                            <div className="flex gap-2">
                              <button
                                onClick={handleGenerateAiPlan}
                                className="text-orange-700 hover:text-orange-900 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Clock className="h-3 w-3" /> Re-generate
                              </button>
                            </div>
                          </div>
                          <div className="p-5 max-h-[400px] overflow-y-auto text-sm text-slate-800 leading-relaxed font-sans markdown-body">
                            <ReactMarkdown>{selectedStudent.aiInterventionPlan}</ReactMarkdown>
                          </div>
                        </div>
                      )}

                      {!selectedStudent.aiInterventionPlan && !aiLoadingStage && (
                        <div className="text-center p-6 bg-orange-50/10 border border-dashed border-orange-200 rounded-xl text-xs text-slate-500 font-sans">
                          <FileText className="h-6 w-6 text-orange-400 mx-auto mb-1.5" />
                          No active intervention plan generated for this student yet. Click the &apos;Generate AI Plan&apos; button above to begin.
                        </div>
                      )}

                    </div>

                    {/* Section: Counseling Logs Ledger & Action Log */}
                    <div className="border-t border-slate-150 pt-6">
                      <h3 className="text-sm font-bold text-slate-900 font-display flex items-center gap-1.5 mb-4">
                        <BookMarked className="h-4 w-4 text-orange-600" />
                        Counselling Session Logs Timeline
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                        
                        {/* New Session Log Form (Span 5) */}
                        <form onSubmit={handleAddNotes} className="md:col-span-5 bg-slate-50/50 p-5 rounded-2xl border border-slate-200 flex flex-col gap-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-200 pb-1">
                            Record Counselor Actions
                          </span>
                          
                          <div>
                            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Counselor / Officer Name</label>
                            <input
                              type="text"
                              required
                              value={notesForm.counselorName}
                              onChange={(e) => setNotesForm({ ...notesForm, counselorName: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-1 focus:ring-orange-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Session Case Notes</label>
                            <textarea
                              required
                              rows={2}
                              value={notesForm.notes}
                              placeholder="Describe student grievances or household obstacles..."
                              onChange={(e) => setNotesForm({ ...notesForm, notes: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Incentives / Action Taken</label>
                            <input
                              type="text"
                              value={notesForm.actionTaken}
                              placeholder="e.g., Enrolled in free textbook scheme."
                              onChange={(e) => setNotesForm({ ...notesForm, actionTaken: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-1 focus:ring-orange-500"
                            />
                          </div>

                          <button
                            type="submit"
                            className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold py-2 rounded-xl cursor-pointer transition-colors mt-1"
                          >
                            Save Counselling Entry
                          </button>
                        </form>

                        {/* Historic logs timeline (Span 7) */}
                        <div className="md:col-span-7 flex flex-col gap-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-200 pb-1">
                            Historic Session History ({selectedStudent.counsellingNotes.length})
                          </span>

                          <div className="overflow-y-auto max-h-[220px] flex flex-col gap-3 pr-1">
                            {selectedStudent.counsellingNotes.length === 0 ? (
                              <div className="text-center p-8 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-400">
                                No historic counselling logs recorded. Use the counselor recorder form to establish the student case.
                              </div>
                            ) : (
                              selectedStudent.counsellingNotes.map((log) => (
                                <div key={log.id} className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm text-xs relative">
                                  <div className="flex justify-between font-semibold text-slate-900 mb-1">
                                    <span className="text-orange-700">{log.counselorName}</span>
                                    <span className="font-mono text-slate-500 text-[10px]">{log.date}</span>
                                  </div>
                                  <p className="text-slate-700 font-sans leading-relaxed mb-2">{log.notes}</p>
                                  {log.actionTaken && (
                                    <div className="bg-slate-50 border border-slate-100 p-1.5 rounded-lg text-[10px] text-slate-600">
                                      <strong>Resolution Action:</strong> {log.actionTaken}
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                      </div>
                    </div>

                  </div>

                </div>
              ) : (
                <div className="h-full min-h-[500px] flex flex-col items-center justify-center bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm">
                  <Compass className="h-12 w-12 text-slate-300 mb-2 animate-bounce" />
                  <h3 className="font-bold text-slate-700 text-sm">Select Student Portfolio</h3>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    Choose an at-risk student card from the left panel to simulate variables, run diagnostics, review logs, and deploy AI intervention programs.
                  </p>
                </div>
              )}
            </section>

          </div>
        )}

        {/* ======================= TAB 2: STATE POLICY MAKER ANALYTICS ======================= */}
        {activeTab === "policy" && (
          <div className="flex flex-col gap-6 text-left">
            
            {/* Top State Welfare Metrics bento row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">STATE STUDENTS MONITORED</span>
                  <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
                    <Users className="h-4 w-4" />
                  </div>
                </div>
                <span className="text-3xl font-black font-display text-slate-900 leading-none">23,800+</span>
                <span className="block text-[10px] text-slate-400 mt-1.5">Live active Class 9-12 registry</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">ESTIMATED DROPOUT RISK</span>
                  <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                </div>
                <span className="text-3xl font-black font-display text-red-600 leading-none">11.2%</span>
                <span className="block text-[10px] text-slate-400 mt-1.5">Forecast based on attendance deficits</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">ACTIVE INTERVENTIONS</span>
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </div>
                <span className="text-3xl font-black font-display text-emerald-600 leading-none">4,281</span>
                <span className="block text-[10px] text-slate-400 mt-1.5">Active counselor case ledgers</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">STATE SCHEMES ALIGNED</span>
                  <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
                    <Building2 className="h-4 w-4" />
                  </div>
                </div>
                <span className="text-3xl font-black font-display text-orange-600 leading-none">4 Portfolios</span>
                <span className="block text-[10px] text-slate-400 mt-1.5">Bicycles, boarding houses, stipends</span>
              </div>
            </div>

            {/* Charts & Map Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* State Risk Drivers Breakdown Chart (Span 7) */}
              <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-1.5 mb-1">
                    <TrendingUp className="h-4 w-4 text-orange-600" />
                    Socio-Economic Driver Correlations
                  </h3>
                  <p className="text-xs text-slate-500 leading-normal mb-4 font-sans">
                    Quantified count of at-risk students affected by regional challenges across surveyed schools (Shala Darpan audit). Use this mapping to guide policy budget requests.
                  </p>
                </div>

                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={riskDriversData}
                      layout="vertical"
                      margin={{ top: 10, right: 30, left: 40, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} stroke="#f1f5f9" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                      <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={10} width={120} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Bar dataKey="count" fill="#e07a5f" radius={[0, 4, 4, 0]}>
                        {riskDriversData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* State-wide General Risk distribution (Span 5) */}
              <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-1.5 mb-1">
                    <Layers className="h-4 w-4 text-orange-600" />
                    Statewide Risk Stratification
                  </h3>
                  <p className="text-xs text-slate-500 leading-normal mb-4 font-sans">
                    Proportional assessment of current school dropout thresholds in Rajasthan.
                  </p>
                </div>

                <div className="h-[220px] flex items-center justify-center relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stateRiskPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {stateRiskPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" fontSize={11} />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Absolute Center total info */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none mb-4">
                    <span className="block text-[10px] text-slate-400 font-mono">TOTAL CASES</span>
                    <span className="block text-lg font-bold text-slate-700">{students.length}</span>
                  </div>
                </div>

                <div className="mt-2 text-center text-[10px] text-slate-500 bg-slate-50 border border-slate-100 p-2.5 rounded-xl font-sans">
                  Risk scoring calculates weighted metrics: **Attendance (35%)**, **Academic GPAs (35%)**, and **Socio-Economic indicators (30%)**.
                </div>
              </div>

            </div>

            {/* Statewide District Metrics Table */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mt-2">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-orange-600" />
                  Unified Shala Darpan District Metrics Ledger
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-sans">
                  State-level district scorecard aggregated from live rural institutions. Sortable state registers to allocate bicycle distributions or budget residential hostels.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-mono text-[10px] uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4 font-bold">District</th>
                      <th className="py-3.5 px-4 font-bold text-right">Monitored Students</th>
                      <th className="py-3.5 px-4 font-bold text-center">High Risk Count</th>
                      <th className="py-3.5 px-4 font-bold text-center">Medium Risk Count</th>
                      <th className="py-3.5 px-4 font-bold text-right">Avg Attendance</th>
                      <th className="py-3.5 px-4 font-bold text-right">Avg Performance</th>
                      <th className="py-3.5 px-4 font-bold text-right">State Dropout Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-sans">
                    {districts.map((d, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-2.5 px-4 font-bold text-slate-950 flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-orange-500"></span>
                          {d.district}
                        </td>
                        <td className="py-2.5 px-4 text-right font-medium">{d.totalStudents.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 font-bold text-[10px]">
                            {d.highRiskCount}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 font-bold text-[10px]">
                            {d.mediumRiskCount}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-medium">{d.averageAttendance}%</td>
                        <td className="py-2.5 px-4 text-right font-mono font-medium">{d.averagePerformance}%</td>
                        <td className="py-2.5 px-4 text-right text-red-600 font-bold font-mono">{d.dropoutRatePercentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Policy Builder and Recommended Actions section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">
              
              {/* Left Form: Propose initiative (Span 5) */}
              <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-1.5 mb-2">
                  <Plus className="h-4 w-4 text-orange-600" />
                  Propose District Intervention Initiative
                </h3>
                <p className="text-xs text-slate-500 leading-normal mb-4 font-sans">
                  Publish targeted educational directives based on monitored regional socio-economic triggers. These will integrate with district budget files.
                </p>

                <form onSubmit={handleAddPolicy} className="flex flex-col gap-3.5 text-xs text-slate-700">
                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">PROPOSAL TITLE</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Barmer Solar Lantern Distribution"
                      value={policyForm.title}
                      onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">TARGET COHORT / SCHEME</label>
                    <select
                      value={policyForm.targetCategory}
                      onChange={(e) => setPolicyForm({ ...policyForm, targetCategory: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                    >
                      <option value="High Transit / Girls">High Transit / Girls (Distance Commutes)</option>
                      <option value="Bilingual Bridge Materials">Bilingual tribal schools (Language Barriers)</option>
                      <option value="Seasonal Labor remedial Timing">Seasonal Migration (Crop/Brick kiln cycles)</option>
                      <option value="Tribal Scholarships (SC/ST/SBC)">Tribal Scholarships (SC/ST/SBC)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">PROPOSAL DETAILS & SCOPE</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Detail physical location implementation, block coordinates, resource logistics, or agency responsibilities..."
                      value={policyForm.description}
                      onChange={(e) => setPolicyForm({ ...policyForm, description: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">BUDGET ESTIMATE</label>
                      <input
                        type="text"
                        placeholder="e.g., ₹2.5 Crores"
                        value={policyForm.budgetRequired}
                        onChange={(e) => setPolicyForm({ ...policyForm, budgetRequired: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">ASSESSED IMPACT</label>
                      <select
                        value={policyForm.impactScore}
                        onChange={(e) => setPolicyForm({ ...policyForm, impactScore: e.target.value as "High" | "Medium" })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="bg-orange-600 text-white hover:bg-orange-700 font-bold py-2 rounded-xl cursor-pointer transition-colors shadow shadow-orange-600/10 mt-1"
                  >
                    Propose Statewide Directive
                  </button>
                </form>
              </div>

              {/* Right List: Recommended policy list (Span 7) */}
              <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-1.5 mb-1">
                    <Building2 className="h-4 w-4 text-orange-600" />
                    Directorate Approved Policy Interventions
                  </h3>
                  <p className="text-xs text-slate-500 leading-normal mb-4 font-sans">
                    Current active state directives targeted to resolve infrastructure and socio-economic gaps based on unified predictive audits.
                  </p>
                </div>

                <div className="overflow-y-auto max-h-[380px] flex flex-col gap-4 pr-1">
                  {policies.map((p) => (
                    <div key={p.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col gap-2 relative">
                      
                      {/* Top labels */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-orange-800 uppercase bg-orange-100/50 px-2 py-0.5 rounded-lg border border-orange-100">
                          Target: {p.targetCategory}
                        </span>
                        
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase ${
                            p.actionStatus === "Approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                            p.actionStatus === "Implemented" ? "bg-sky-50 text-sky-700 border-sky-200" :
                            "bg-yellow-50 text-yellow-700 border-yellow-200"
                          }`}>
                            {p.actionStatus}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 font-semibold bg-slate-200/50 border border-slate-300/40 px-1.5 py-0.5 rounded">
                            {p.budgetRequired || "TBD"}
                          </span>
                        </div>
                      </div>

                      <h4 className="font-bold text-xs text-slate-900 font-display mt-1">{p.title}</h4>
                      <p className="text-xs text-slate-600 font-sans leading-relaxed">{p.description}</p>
                      
                      <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[10px] text-slate-500">
                        <span>Assessed Impact Score: <strong>{p.impactScore}</strong></span>
                        <span className="font-mono text-[9px]">{p.id}</span>
                      </div>

                    </div>
                  ))}
                </div>

              </div>

            </div>

          </div>
        )}

        {/* ======================= TAB 3: DATA PORTABILITY HUB ======================= */}
        {activeTab === "portability" && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-left max-w-4xl mx-auto flex flex-col gap-6">
            
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase bg-slate-100 text-slate-600 border border-slate-200 rounded-full font-mono">
                  SHALA DARPAN XML/CSV FORMAT
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full font-mono">
                  Excel Compliant
                </span>
              </div>
              <h2 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
                <Database className="h-5 w-5 text-orange-600" />
                Data Portability and Integration Hub
              </h2>
              <p className="text-xs text-slate-500 font-sans mt-1">
                Download fully compliant, pre-populated school records formatted precisely to Rajasthan&apos;s educational portal schema specifications. Allows seamless manual or batch imports into regional school registries or GIS analysis files.
              </p>
            </div>

            {/* Downloader Widget */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-y border-slate-200 py-6">
              
              {/* CSV direct */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4">
                <div>
                  <div className="p-2.5 bg-orange-600 text-white inline-block rounded-xl mb-2 shadow-md shadow-orange-600/10">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 font-display">Shala Darpan CSV Dataset</h3>
                  <p className="text-xs text-slate-500 font-sans leading-relaxed mt-1">
                    Standard raw CSV dataset containing active student risk rows. Perfect for processing using Python Pandas, SQL inserts, or GIS mapping software.
                  </p>
                </div>

                <a
                  id="link-download-csv"
                  href="/api/export/csv"
                  className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm text-center"
                >
                  <Download className="h-4 w-4" />
                  Download Shala Darpan CSV
                </a>
              </div>

              {/* Excel Optimized CSV */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4">
                <div>
                  <div className="p-2.5 bg-teal-500 text-white inline-block rounded-xl mb-2 shadow-md shadow-teal-500/10">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 font-display">Excel-Optimized CSV (UTF-8 BOM)</h3>
                  <p className="text-xs text-slate-500 font-sans leading-relaxed mt-1">
                    Includes a Byte Order Mark (BOM) to guarantee clean loading of specific Indian rupees (₹), local school names, and caste indices directly when double-clicked in Microsoft Excel.
                  </p>
                </div>

                <a
                  id="link-download-excel"
                  href="/api/export/excel-csv"
                  className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm text-center"
                >
                  <Download className="h-4 w-4" />
                  Download Excel Compatible Format
                </a>
              </div>

            </div>

            {/* Schema Documentation Table */}
            <div>
              <h3 className="font-bold text-sm text-slate-900 font-display flex items-center gap-1.5 mb-2">
                <FileText className="h-4 w-4 text-orange-600" />
                Intervention & Risk Analysis Schema Specifications
              </h3>
              <p className="text-xs text-slate-500 mb-4 font-sans">
                Below is the exact layout of columns included in both downloads. Match these fields exactly when configuring API webhooks or batch CSV schedules.
              </p>

              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50 text-slate-600 font-mono text-[9px] uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">Column Name</th>
                      <th className="py-2.5 px-3 font-bold">Data Type</th>
                      <th className="py-2.5 px-3 font-bold">Shala Darpan Tag</th>
                      <th className="py-2.5 px-3 font-bold">Description</th>
                      <th className="py-2.5 px-3 font-bold">Sample Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-sans">
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Shala_Darpan_ID</td>
                      <td className="py-2 px-3 text-slate-500">String (Unique)</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">RJ-2026-SD-XXXX</td>
                      <td className="py-2 px-3">Unique identification key mapped to unified state registers</td>
                      <td className="py-2 px-3 font-mono">RJ-2026-SD-1049</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Student_Name</td>
                      <td className="py-2 px-3 text-slate-500">String</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">STUD_NAME_VAL</td>
                      <td className="py-2 px-3">Full legal name of candidate</td>
                      <td className="py-2 px-3">Pooja Kanwar</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Attendance_Rate_Percent</td>
                      <td className="py-2 px-3 text-slate-500">Integer (0-100)</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">ATTND_RATE_VAL</td>
                      <td className="py-2 px-3">Aggregated class attendance percentage</td>
                      <td className="py-2 px-3 font-mono">62%</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Caste_Category</td>
                      <td className="py-2 px-3 text-slate-500">Enum</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">SOCIAL_GRP_CAT</td>
                      <td className="py-2 px-3">Demographic category index (SC/ST/OBC/General/SBC)</td>
                      <td className="py-2 px-3 font-semibold">ST</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Distance_To_School_KM</td>
                      <td className="py-2 px-3 text-slate-500">Float</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">COMMUTE_DIST_KM</td>
                      <td className="py-2 px-3">Physical commute length from home residence coordinates</td>
                      <td className="py-2 px-3 font-mono">6.8 KM</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Water_Scarcity_Load_YN</td>
                      <td className="py-2 px-3 text-slate-500">Boolean (Y/N)</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">CHORE_H2O_LOAD</td>
                      <td className="py-2 px-3">Identifies gender-specific burden of morning water gathering</td>
                      <td className="py-2 px-3 font-semibold text-red-600">Y</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">Calculated_Risk_Score_Percent</td>
                      <td className="py-2 px-3 text-slate-500">Integer (0-100)</td>
                      <td className="py-2 px-3 text-orange-600 font-mono font-semibold">RISK_SCORE_VAL</td>
                      <td className="py-2 px-3">Output of weighted dropout algorithm</td>
                      <td className="py-2 px-3 font-mono text-red-600">82%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Code Integration block */}
            <div className="bg-slate-950 text-slate-300 p-4 rounded-2xl font-mono text-xs relative">
              <span className="block text-[9px] text-slate-500 font-semibold uppercase mb-2 border-b border-slate-800 pb-1">
                PYTHON BATCH INGESTION EXCERPT
              </span>
              <pre className="text-left overflow-x-auto text-emerald-400">
{`import pandas as pd

# Ingest compliant Shala Darpan export directly 
df = pd.read_csv("Shala_Darpan_Dropout_Risk_Dataset.csv")

# Segment High Risk candidates for regional welfare bicycle dispatches
high_risk_girls = df[
    (df['Assessed_Risk_Level'] == 'High') & 
    (df['Gender'] == 'Female') & 
    (df['Distance_To_School_KM'] > 3.0)
]

print(f"Triggered Cycle Despatches for: {len(high_risk_girls)} girls.")`}
              </pre>
            </div>

          </div>
        )}

      </main>

      {/* 3. Add Student Modal Dialog Box */}
      {showAddModal && (
        <div id="add-student-modal" className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-100 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-left">
            
            {/* Header */}
            <div className="bg-white p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-2">
                  <Plus className="h-5 w-5 text-orange-600" />
                  Register Candidate in Panchayat Database
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Input academic, attendance, and household parameters. Risk scoring will run instantly.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddStudent} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
              
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Student Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Chandra Shekhar"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Grade Level</label>
                <select
                  value={newStudent.grade}
                  onChange={(e) => setNewStudent({ ...newStudent, grade: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                >
                  <option value="Class 9">Class 9</option>
                  <option value="Class 10">Class 10</option>
                  <option value="Class 11">Class 11</option>
                  <option value="Class 12">Class 12</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Age</label>
                <input
                  type="number"
                  required
                  min="10"
                  max="20"
                  value={newStudent.age}
                  onChange={(e) => setNewStudent({ ...newStudent, age: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Gender</label>
                <select
                  value={newStudent.gender}
                  onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">District Location</label>
                <select
                  value={newStudent.district}
                  onChange={(e) => setNewStudent({ ...newStudent, district: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                >
                  <option value="Barmer">Barmer</option>
                  <option value="Jaisalmer">Jaisalmer</option>
                  <option value="Udaipur">Udaipur</option>
                  <option value="Karauli">Karauli</option>
                  <option value="Banswara">Banswara</option>
                  <option value="Jodhpur">Jodhpur</option>
                  <option value="Jaipur">Jaipur</option>
                  <option value="Tonk">Tonk</option>
                  <option value="Sirohi">Sirohi</option>
                  <option value="Kota">Kota</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">School / Institution Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Govt Sr Secondary School, Phalodi"
                  value={newStudent.schoolName}
                  onChange={(e) => setNewStudent({ ...newStudent, schoolName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Initial Attendance Rate (%)</label>
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  value={newStudent.attendanceRate}
                  onChange={(e) => setNewStudent({ ...newStudent, attendanceRate: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Initial Academic Performance Score (%)</label>
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  value={newStudent.academicPerformance}
                  onChange={(e) => setNewStudent({ ...newStudent, academicPerformance: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Caste Category</label>
                <select
                  value={newStudent.casteCategory}
                  onChange={(e) => setNewStudent({ ...newStudent, casteCategory: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                >
                  <option value="General">General</option>
                  <option value="OBC">OBC</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="SBC">SBC</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Parental Literacy</label>
                <select
                  value={newStudent.parentalLiteracy}
                  onChange={(e) => setNewStudent({ ...newStudent, parentalLiteracy: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none"
                >
                  <option value="Both Literate">Both Literate</option>
                  <option value="Mother Illiterate Only">Mother Illiterate Only</option>
                  <option value="Father Illiterate Only">Father Illiterate Only</option>
                  <option value="Both Illiterate">Both Illiterate</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Annual Household Income (INR)</label>
                <input
                  type="number"
                  required
                  value={newStudent.annualHouseholdIncome}
                  onChange={(e) => setNewStudent({ ...newStudent, annualHouseholdIncome: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Transit Distance to School (KM)</label>
                <input
                  type="number"
                  required
                  step="0.1"
                  value={newStudent.distanceToSchoolKm}
                  onChange={(e) => setNewStudent({ ...newStudent, distanceToSchoolKm: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div className="md:col-span-2 border-t border-slate-100 pt-3 mt-1 flex flex-col gap-2">
                <span className="block font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                  Socio-Economic Threat Identifiers
                </span>
                
                <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-700">
                  <label className="flex items-center gap-1.5 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newStudent.waterScarcityLoad}
                      onChange={(e) => setNewStudent({ ...newStudent, waterScarcityLoad: e.target.checked })}
                      className="accent-orange-600"
                    />
                    <span>Morning Water Gathering Burden (Daily 2+ hrs)</span>
                  </label>

                  <label className="flex items-center gap-1.5 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newStudent.languageBarrier}
                      onChange={(e) => setNewStudent({ ...newStudent, languageBarrier: e.target.checked })}
                      className="accent-orange-600"
                    />
                    <span>Linguistic barrier (Struggles with Standard textbooks)</span>
                  </label>

                  <label className="flex items-center gap-1.5 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newStudent.seasonalMigrantFamily}
                      onChange={(e) => setNewStudent({ ...newStudent, seasonalMigrantFamily: e.target.checked })}
                      className="accent-orange-600"
                    />
                    <span>Seasonal Migration (Mid-term brick/crop movements)</span>
                  </label>

                  <label className="flex items-center gap-1.5 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer">
                    <select
                      value={newStudent.agriculturalLaborExposure}
                      onChange={(e) => setNewStudent({ ...newStudent, agriculturalLaborExposure: e.target.value as any })}
                      className="bg-transparent border-0 outline-none w-full text-slate-700 focus:ring-0"
                    >
                      <option value="None">No Agricultural Labor Obligations</option>
                      <option value="Medium">Medium Agricultural Labor Obligations</option>
                      <option value="High">High Sowing/Harvesting Labor Obligations</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="md:col-span-2 border-t border-slate-200 pt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold px-4 py-2 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-5 py-2 rounded-xl cursor-pointer transition-colors shadow-md shadow-orange-600/10"
                >
                  Confirm Ingestion
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-8 border-t border-slate-800 mt-12 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-orange-500" />
            <span className="font-bold text-slate-300 font-display">Rajasthan Directorate of Secondary Education Portal</span>
          </div>
          <div className="text-center md:text-right text-[10px]">
            <p>© 2026 Department of School Education, Govt. of Rajasthan. Mapped to Unified Shala Darpan Central Protocols.</p>
            <p className="mt-0.5 text-slate-500">Secure AES API connections mapped under Local Panchayat District Boards.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
