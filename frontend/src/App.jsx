import React, { useState, useEffect, useRef } from "react";
import {
  Search, Upload, FileText, MapPin, Bookmark, BookmarkCheck,
  ExternalLink, Sparkles, RefreshCw, X, Plus,
  Clock, CheckCircle2, AlertCircle, Building2, Filter, Loader2, Heart
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "";

const LOCATIONS = [
  "Abu Dhabi",
  "Al Ain",
  "Mussafah",
  "Khalifa City",
  "Yas Island",
  "United Arab Emirates",
];

const normalizeEmploymentType = (val) => {
  if (!val) return "Full-time";
  const s = String(val).toLowerCase();
  if (s.includes("دوام كامل") || s.includes("full")) return "Full-time";
  if (s.includes("دوام جزئي") || s.includes("part")) return "Part-time";
  if (s.includes("contract")) return "Contract";
  if (s.includes("intern")) return "Internship";
  return val;
};

// Cute inline SVG Hello Kitty-style bow
const CuteBow = ({ className = "w-7 h-5" }) => (
  <svg viewBox="0 0 64 40" className={className} fill="none">
    <path d="M28 20 C16 4, 2 6, 4 20 C2 34, 16 36, 28 20 Z" fill="#ff4d8d" stroke="#881337" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M36 20 C48 4, 62 6, 60 20 C62 34, 48 36, 36 20 Z" fill="#ff4d8d" stroke="#881337" strokeWidth="2.5" strokeLinejoin="round" />
    <ellipse cx="32" cy="20" rx="7" ry="6.5" fill="#ff85b3" stroke="#881337" strokeWidth="2.5" />
    <circle cx="15" cy="17" r="2.2" fill="#ffd6e7" />
    <circle cx="49" cy="17" r="2.2" fill="#ffd6e7" />
  </svg>
);

// Cute inline SVG Hello Kitty-style face for the header logo
const KittyFace = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 100 88" className={className} fill="none">
    {/* Ears + Head */}
    <path
      d="M22 32 L18 10 C18 6, 24 5, 30 10 L40 20 C45 19, 55 19, 60 20 L70 10 C76 5, 82 6, 82 10 L78 32 C85 39, 88 48, 86 58 C84 72, 68 80, 50 80 C32 80, 16 72, 14 58 C12 48, 15 39, 22 32 Z"
      fill="#ffffff"
      stroke="#881337"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    {/* Eyes */}
    <ellipse cx="35" cy="52" rx="3.4" ry="4.6" fill="#4c0519" />
    <ellipse cx="65" cy="52" rx="3.4" ry="4.6" fill="#4c0519" />
    {/* Nose */}
    <ellipse cx="50" cy="59" rx="4.8" ry="3.4" fill="#fde047" stroke="#881337" strokeWidth="2.2" />
    {/* Whiskers */}
    <path d="M12 48 L24 50 M10 56 L23 56 M13 64 L24 61" stroke="#881337" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M88 48 L76 50 M90 56 L77 56 M87 64 L76 61" stroke="#881337" strokeWidth="2.6" strokeLinecap="round" />
    {/* Signature Pink Bow on ear */}
    <g transform="translate(56, 4) rotate(18)">
      <path d="M14 10 C7 1, 0 2, 1 10 C0 18, 7 19, 14 10 Z" fill="#ff4d8d" stroke="#881337" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M18 10 C25 1, 32 2, 31 10 C32 18, 25 19, 18 10 Z" fill="#ff4d8d" stroke="#881337" strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="16" cy="10" rx="4.2" ry="4" fill="#ff85b3" stroke="#881337" strokeWidth="2.4" />
    </g>
  </svg>
);

// Tiled translucent Hello Kitty-style background pattern (data URI SVG)
const KITTY_BG_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cg opacity='0.18' transform='translate(40,42) scale(0.9)'%3E%3Cpath d='M22 32 L18 10 C18 6, 24 5, 30 10 L40 20 C45 19, 55 19, 60 20 L70 10 C76 5, 82 6, 82 10 L78 32 C85 39, 88 48, 86 58 C84 72, 68 80, 50 80 C32 80, 16 72, 14 58 C12 48, 15 39, 22 32 Z' fill='%23ffffff' stroke='%23f472b6' stroke-width='3.5' stroke-linejoin='round'/%3E%3Cellipse cx='35' cy='52' rx='3.2' ry='4.4' fill='%23ec4899'/%3E%3Cellipse cx='65' cy='52' rx='3.2' ry='4.4' fill='%23ec4899'/%3E%3Cellipse cx='50' cy='59' rx='4.5' ry='3.2' fill='%23fde047' stroke='%23f472b6' stroke-width='2'/%3E%3Cpath d='M12 48 L24 50 M10 56 L23 56 M13 64 L24 61 M88 48 L76 50 M90 56 L77 56 M87 64 L76 61' stroke='%23f472b6' stroke-width='2.4' stroke-linecap='round'/%3E%3Cg transform='translate(56, 4) rotate(18)'%3E%3Cpath d='M14 10 C7 1, 0 2, 1 10 C0 18, 7 19, 14 10 Z' fill='%23ff4d8d' stroke='%23db2777' stroke-width='2'/%3E%3Cpath d='M18 10 C25 1, 32 2, 31 10 C32 18, 25 19, 18 10 Z' fill='%23ff4d8d' stroke='%23db2777' stroke-width='2'/%3E%3Cellipse cx='16' cy='10' rx='4' ry='3.8' fill='%23ff85b3' stroke='%23db2777' stroke-width='2'/%3E%3C/g%3E%3C/g%3E%3Ccircle cx='18' cy='18' r='2.5' fill='%23fbcfe8'/%3E%3Ccircle cx='155' cy='35' r='3' fill='%23f9a8d4' opacity='0.5'/%3E%3Ccircle cx='30' cy='150' r='3' fill='%23f9a8d4' opacity='0.5'/%3E%3Ccircle cx='148' cy='148' r='2.5' fill='%23fbcfe8'/%3E%3C/svg%3E")`;

const ScoreRing = ({ score = 0 }) => {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const color = score >= 75 ? "#ec4899" : score >= 50 ? "#f472b6" : "#fb7185";

  return (
    <div className="relative flex items-center justify-center w-14 h-14 shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} stroke="#fce7f3" strokeWidth="5" fill="none" />
        <circle
          cx="28" cy="28" r={radius} stroke={color} strokeWidth="5" fill="none"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-xs font-extrabold text-pink-900">{score}%</span>
    </div>
  );
};

export default function App() {
  const fileInputRef = useRef(null);

  // Resume state
  const [resumeMode, setResumeMode] = useState("upload");
  const [resumeText, setResumeText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [candidate, setCandidate] = useState(null);
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState("");

  // Search state
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("Abu Dhabi");
  const [datePosted, setDatePosted] = useState("week");
  const [employmentType, setEmploymentType] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);

  // Results & UI state
  const [activeTab, setActiveTab] = useState("search");
  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [health, setHealth] = useState(null);

  // Modal state
  const [selectedJob, setSelectedJob] = useState(null);
  const [tips, setTips] = useState([]);
  const [loadingTips, setLoadingTips] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth({ status: "offline" }));
    loadSavedJobs();
  }, []);

  const loadSavedJobs = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/saved`);
      if (res.ok) setSavedJobs(await res.json());
    } catch {
      // Backend offline handled by health pill
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/parse-resume`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to parse resume");
      setCandidate(data);
      setSkills(data.skills || []);
      if (data.suggested_roles?.[0] && !query) setQuery(data.suggested_roles[0]);
    } catch (err) {
      setError(err.message);
    } finally {
      setParsing(false);
    }
  };

  const handleTextParse = async () => {
    if (!resumeText.trim()) return;
    setParsing(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/parse-resume-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: resumeText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to parse resume text");
      setCandidate(data);
      setSkills(data.skills || []);
      if (data.suggested_roles?.[0] && !query) setQuery(data.suggested_roles[0]);
    } catch (err) {
      setError(err.message);
    } finally {
      setParsing(false);
    }
  };

  const addSkill = (e) => {
    e.preventDefault();
    const s = newSkill.trim();
    if (s && !skills.includes(s)) setSkills([...skills, s]);
    setNewSkill("");
  };

  const removeSkill = (s) => setSkills(skills.filter((item) => item !== s));

  const searchJobs = async (overrideQuery, forceRefresh = false) => {
    const q = (overrideQuery ?? query).trim();
    if (q.length < 2) {
      setError("Enter a job title or keyword (at least 2 characters).");
      return;
    }
    setActiveTab("search");
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        query: q,
        location,
        date_posted: datePosted,
        remote_only: String(remoteOnly),
        refresh: String(forceRefresh),
      });
      if (employmentType) params.set("employment_type", employmentType);
      if (skills.length > 0) params.set("skills", skills.join(","));

      const res = await fetch(`${API_BASE}/api/jobs?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Job search failed");
      setJobs(data.jobs || []);
      setSource(data.source || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isSaved = (id) => savedJobs.some((j) => j.id === id);

  const toggleSave = async (job) => {
    if (isSaved(job.id)) {
      await fetch(`${API_BASE}/api/saved/${encodeURIComponent(job.id)}`, { method: "DELETE" });
      setSavedJobs(savedJobs.filter((j) => j.id !== job.id));
    } else {
      await fetch(`${API_BASE}/api/saved`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(job),
      });
      setSavedJobs([job, ...savedJobs]);
    }
  };

  const openJob = (job) => {
    setSelectedJob(job);
    setTips([]);
  };

  const generateTailorTips = async () => {
    if (!selectedJob) return;
    setLoadingTips(true);
    try {
      const res = await fetch(`${API_BASE}/api/tailor-tips`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skills,
          job_title: selectedJob.title,
          job_description: selectedJob.description,
        }),
      });
      const data = await res.json();
      if (res.ok) setTips(data.tips || []);
      else setError(data.detail || "Could not generate tailoring tips");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTips(false);
    }
  };

  const displayedJobs = activeTab === "saved" ? savedJobs : jobs;

  return (
    <div
      className="min-h-screen w-full text-pink-950 font-sans"
      style={{
        backgroundColor: "#ffe4f0",
        backgroundImage: KITTY_BG_SVG,
        backgroundSize: "180px 180px",
        backgroundRepeat: "repeat",
      }}
    >
      {/* Cute Pink Header */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b-2 border-pink-200 px-6 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-200 via-pink-100 to-rose-200 flex items-center justify-center shadow-md border-2 border-pink-300">
              <KittyFace className="w-10 h-10" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-pink-700 leading-tight flex items-center gap-1.5">
                Job ethuku papa!! <Heart className="w-4 h-4 fill-pink-500 text-pink-500" />
              </h1>
              <p className="text-[11px] font-medium text-pink-500">
                Abu Dhabi & UAE • Cute Multi-Industry Job Matcher 🎀
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border ${
                health?.status === "ok"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  health?.status === "ok" ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              {health?.status === "ok" ? "Backend Connected" : "Backend Offline"}
            </span>
            <button
              onClick={() => setActiveTab(activeTab === "saved" ? "search" : "saved")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold transition-colors"
            >
              <Bookmark className="w-3.5 h-3.5 fill-pink-400 text-pink-600" />
              Saved ({savedJobs.length})
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Resume & Skills */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="relative bg-white/95 backdrop-blur-sm rounded-3xl border-2 border-pink-200 p-5 shadow-md shadow-pink-100/80">
            <CuteBow className="w-8 h-5 absolute -top-3 right-5" />
            <h2 className="text-sm font-extrabold text-pink-700 flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-pink-500" />
              Your Resume
            </h2>

            <div className="flex gap-1 bg-pink-50 p-1 rounded-2xl mb-3 text-xs font-bold border border-pink-100">
              <button
                onClick={() => setResumeMode("upload")}
                className={`flex-1 py-1.5 rounded-xl transition-all ${
                  resumeMode === "upload"
                    ? "bg-pink-500 text-white shadow-sm"
                    : "text-pink-600 hover:bg-pink-100"
                }`}
              >
                Upload File
              </button>
              <button
                onClick={() => setResumeMode("paste")}
                className={`flex-1 py-1.5 rounded-xl transition-all ${
                  resumeMode === "paste"
                    ? "bg-pink-500 text-white shadow-sm"
                    : "text-pink-600 hover:bg-pink-100"
                }`}
              >
                Paste Text
              </button>
            </div>

            {resumeMode === "upload" ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-pink-300 hover:border-pink-500 bg-pink-50/50 hover:bg-pink-50 rounded-2xl p-6 text-center cursor-pointer transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                {parsing ? (
                  <Loader2 className="w-6 h-6 mx-auto text-pink-500 animate-spin mb-2" />
                ) : (
                  <Upload className="w-6 h-6 mx-auto text-pink-400 mb-2" />
                )}
                <p className="text-xs font-bold text-pink-800">
                  {parsing ? "Extracting skills..." : "Click to upload PDF, DOCX, or TXT"}
                </p>
                <p className="text-[11px] text-pink-500 mt-1">
                  Sales, HR, Receptionist, Hospitality, IT & more 💕
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  rows={5}
                  placeholder="Paste your resume text here..."
                  className="w-full text-xs bg-pink-50/50 text-pink-950 placeholder-pink-300 border-2 border-pink-200 rounded-2xl p-3 focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
                <button
                  onClick={handleTextParse}
                  disabled={parsing || !resumeText.trim()}
                  className="w-full py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 disabled:from-pink-200 disabled:to-pink-200 text-white text-xs font-bold rounded-full shadow-sm"
                >
                  {parsing ? "Parsing..." : "Extract Skills with AI ✨"}
                </button>
              </div>
            )}

            {candidate?.suggested_roles?.length > 0 && (
              <div className="mt-4 pt-3 border-t border-pink-100">
                <p className="text-[11px] font-bold text-pink-500 uppercase tracking-wide mb-2">
                  Suggested Roles (click to search)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {candidate.suggested_roles.map((role) => (
                    <button
                      key={role}
                      onClick={() => {
                        setQuery(role);
                        searchJobs(role);
                      }}
                      className="text-xs bg-pink-100 hover:bg-pink-200 text-pink-800 px-3 py-1 rounded-full font-semibold"
                    >
                      🎀 {role}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Skills Manager */}
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl border-2 border-pink-200 p-5 shadow-md shadow-pink-100/80">
            <h2 className="text-sm font-extrabold text-pink-700 mb-2.5">
              Match Skills ({skills.length})
            </h2>
            <form onSubmit={addSkill} className="flex gap-2 mb-3">
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add skill (e.g. Sales, Excel)..."
                className="flex-1 text-xs bg-pink-50/70 text-pink-950 placeholder-pink-400 border-2 border-pink-200 rounded-full px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-full shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {skills.length === 0 ? (
                <p className="text-xs text-pink-500">
                  Upload a resume or add skills manually to see cute match scores.
                </p>
              ) : (
                skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 text-xs font-semibold bg-pink-100 text-pink-800 px-3 py-1 rounded-full border border-pink-200"
                  >
                    {s}
                    <button onClick={() => removeSkill(s)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* Right Column: Search & Results */}
        <section className="lg:col-span-8 space-y-4">
          {/* Search Controls */}
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl border-2 border-pink-200 p-5 shadow-md shadow-pink-100/80 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-pink-400 absolute left-3.5 top-3" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && searchJobs()}
                  placeholder="Job title (e.g. Receptionist, Sales, HR, Accountant)..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-pink-50/70 text-pink-950 placeholder-pink-400 border-2 border-pink-200 rounded-full focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>
              <div className="relative sm:w-44">
                <MapPin className="w-4 h-4 text-pink-400 absolute left-3.5 top-3" />
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 text-sm bg-pink-50/70 text-pink-900 font-semibold border-2 border-pink-200 rounded-full focus:outline-none focus:ring-2 focus:ring-pink-400"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => searchJobs(undefined, false)}
                disabled={loading}
                className="px-6 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 disabled:from-pink-200 disabled:to-pink-200 text-white text-sm font-bold rounded-full shadow-md shadow-pink-200 flex items-center justify-center gap-2 transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Search
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-pink-700 pt-1">
              <span className="inline-flex items-center gap-1 font-bold">
                <Filter className="w-3.5 h-3.5 text-pink-500" /> Filters:
              </span>
              <select
                value={datePosted}
                onChange={(e) => setDatePosted(e.target.value)}
                className="border-2 border-pink-200 rounded-full px-3 py-1 bg-white text-pink-900 font-medium focus:outline-none"
              >
                <option value="today">Today</option>
                <option value="3days">Last 3 days</option>
                <option value="week">Past week</option>
                <option value="month">Past month</option>
                <option value="all">Any time</option>
              </select>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="border-2 border-pink-200 rounded-full px-3 py-1 bg-white text-pink-900 font-medium focus:outline-none"
              >
                <option value="">All types</option>
                <option value="FULLTIME">Full-time</option>
                <option value="PARTTIME">Part-time</option>
                <option value="CONTRACTOR">Contract</option>
                <option value="INTERN">Internship</option>
              </select>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => setRemoteOnly(e.target.checked)}
                  className="accent-pink-500 w-3.5 h-3.5"
                />
                Remote only
              </label>
              <button
                onClick={() => searchJobs(undefined, true)}
                title="Bypass 24h cache and use 1 JSearch credit"
                className="ml-auto inline-flex items-center gap-1 font-semibold text-pink-600 hover:text-rose-600"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Fresh Search
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 border-2 border-rose-200 text-rose-700 text-xs font-medium rounded-2xl p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Status Bar */}
          <div className="flex items-center justify-between text-xs font-semibold text-pink-700 px-2">
            <span>
              {activeTab === "saved"
                ? `Showing ${savedJobs.length} saved job(s) 💖`
                : jobs.length > 0
                ? `Found ${jobs.length} jobs in ${location} ${source === "cache" ? "(cached • 0 credits used)" : "(live JSearch)"}`
                : "Search any role in Abu Dhabi & surrounding areas 🎀"}
            </span>
          </div>

          {/* Job List */}
          <div className="space-y-3">
            {displayedJobs.map((job) => (
              <div
                key={job.id}
                onClick={() => openJob(job)}
                className="bg-white/95 backdrop-blur-sm rounded-3xl border-2 border-pink-200 hover:border-pink-400 p-4 shadow-sm hover:shadow-md hover:shadow-pink-100 cursor-pointer transition-all flex gap-4 items-start"
              >
                {skills.length > 0 && <ScoreRing score={job.score ?? 0} />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-pink-950">{job.title}</h3>
                      <p className="text-xs text-pink-700 flex items-center gap-1.5 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-pink-400" />
                        {job.company} • {job.location}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSave(job);
                      }}
                      className="p-2 rounded-full hover:bg-pink-50 text-pink-400 hover:text-pink-600"
                    >
                      {isSaved(job.id) ? (
                        <BookmarkCheck className="w-4 h-4 fill-pink-500 text-pink-600" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-2 text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 font-bold">
                      {job.platform}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium border border-rose-100">
                      {normalizeEmploymentType(job.employment_type)}
                    </span>
                    {job.salary && job.salary !== "Not disclosed" && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                        {job.salary}
                      </span>
                    )}
                    {job.posted && (
                      <span className="inline-flex items-center gap-1 text-pink-400 font-medium">
                        <Clock className="w-3 h-3" /> {job.posted}
                      </span>
                    )}
                  </div>

                  {job.matched_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {job.matched_skills.slice(0, 5).map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold bg-pink-50 text-pink-700 border border-pink-200 px-2.5 py-0.5 rounded-full"
                        >
                          <CheckCircle2 className="w-3 h-3 text-pink-500" /> {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Job Detail Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 bg-pink-950/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="relative bg-white border-2 border-pink-200 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-pink-900">{selectedJob.title}</h2>
                <p className="text-sm text-pink-600 font-medium">
                  {selectedJob.company} • {selectedJob.location} • {selectedJob.platform}
                </p>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-full hover:bg-pink-100 text-pink-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-pink-100 text-pink-800 font-semibold">
                {normalizeEmploymentType(selectedJob.employment_type)}
              </span>
              {selectedJob.salary && (
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  {selectedJob.salary}
                </span>
              )}
              {selectedJob.posted && (
                <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-medium">
                  Posted {selectedJob.posted}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed border-t border-pink-100 pt-3">
              {selectedJob.description}
            </p>

            {/* AI Tailoring Tips */}
            <div className="bg-pink-50 border border-pink-200 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-pink-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-pink-500" /> AI Resume Tailoring Tips
                </h3>
                <button
                  onClick={generateTailorTips}
                  disabled={loadingTips}
                  className="text-xs bg-pink-500 hover:bg-pink-600 text-white px-3.5 py-1.5 rounded-full font-bold"
                >
                  {loadingTips ? "Generating..." : "Generate Tips ✨"}
                </button>
              </div>
              {tips.length > 0 && (
                <ul className="list-disc list-inside text-xs text-pink-900 space-y-1">
                  {tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-pink-100">
              <button
                onClick={() => toggleSave(selectedJob)}
                className="px-4 py-2 text-xs font-bold rounded-full border-2 border-pink-200 text-pink-700 hover:bg-pink-50"
              >
                {isSaved(selectedJob.id) ? "Saved 💖" : "Save Job"}
              </button>
              <a
                href={selectedJob.apply_link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-sm"
              >
                Apply on {selectedJob.platform} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}