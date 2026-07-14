import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, Loader2, Sparkles, BookOpen } from 'lucide-react';
import axios from 'axios';
import { joinCandidateProgressRoom } from '../services/socket';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:5000';

export default function UploadZone({ jobs, onUploadStart, onJobCreated }) {
  // Ingest state
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  
  // Job criteria upload state
  const [criteriaFile, setCriteriaFile] = useState(null);
  const [criteriaTitle, setCriteriaTitle] = useState('');
  const [criteriaDept, setCriteriaDept] = useState('');
  const [criteriaLoading, setCriteriaLoading] = useState(false);
  const [criteriaSuccess, setCriteriaSuccess] = useState(false);

  const fileInputRef = useRef(null);
  const criteriaInputRef = useRef(null);

  const handleCriteriaChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setCriteriaFile(e.target.files[0]);
      setCriteriaTitle(e.target.files[0].name.replace('.pdf', ''));
      setCriteriaSuccess(false);
    }
  };

  const handleUploadCriteria = async () => {
    if (!criteriaFile) return;
    setCriteriaLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', criteriaFile);
    formData.append('title', criteriaTitle || 'Custom Recruiting Spec');
    formData.append('department', criteriaDept || 'Human Resources');

    try {
      const response = await axios.post(`${GATEWAY_URL}/api/jobs/upload-spec`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const newJob = response.data;
      if (onJobCreated) {
        onJobCreated(newJob);
      }
      setSelectedJobId(newJob._id);
      setCriteriaSuccess(true);
      setCriteriaFile(null);
      setCriteriaTitle('');
      setCriteriaDept('');
      setCriteriaLoading(false);
    } catch (err) {
      setCriteriaLoading(false);
      setError(err.response?.data?.error || "Criteria parsing failed");
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !name || !email || !selectedJobId) {
      setError("Please fill all fields, select/upload a job criteria, and select a candidate resume PDF.");
      return;
    }

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('name', name);
    formData.append('email', email);
    formData.append('jobId', selectedJobId);

    try {
      const response = await axios.post(`${GATEWAY_URL}/api/candidates/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const { candidateId } = response.data;
      joinCandidateProgressRoom(candidateId);
      
      if (onUploadStart) {
        onUploadStart(candidateId, name, file.name);
      }

      setFile(null);
      setName('');
      setEmail('');
      setLoading(false);

    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.error || "Pipeline transmission failure");
    }
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Upload Recruiting Criteria Document */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
        <h3 className="text-xs font-bold mb-3 flex items-center gap-2 text-slate-800 uppercase tracking-wider">
          <BookOpen className="w-4 h-4 text-indigo-600" /> Step 1: Upload Job Specifications
        </h3>
        <p className="text-[10px] text-slate-500 mb-4">
          Upload a Job Requirements PDF. The system will parse it and automatically set it as the reference criteria.
        </p>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="Job Title (e.g. AI Architect)"
              value={criteriaTitle}
              onChange={(e) => setCriteriaTitle(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition"
            />
            <input
              type="text"
              placeholder="Department (e.g. R&D)"
              value={criteriaDept}
              onChange={(e) => setCriteriaDept(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div
            onClick={() => criteriaInputRef.current.click()}
            className="border border-dashed border-slate-200 hover:border-slate-350 bg-slate-50 rounded-xl p-4 text-center cursor-pointer transition-all duration-300"
          >
            <input
              ref={criteriaInputRef}
              type="file"
              className="hidden"
              accept=".pdf"
              onChange={handleCriteriaChange}
            />
            {criteriaFile ? (
              <p className="text-xs text-slate-700 font-semibold">{criteriaFile.name}</p>
            ) : (
              <p className="text-[10px] text-slate-400">Click to select Requirement Specification PDF</p>
            )}
          </div>

          {criteriaFile && (
            <button
              type="button"
              onClick={handleUploadCriteria}
              disabled={criteriaLoading}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              {criteriaLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Parsing Criteria Document...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Set Active Criteria Spec
                </>
              )}
            </button>
          )}

          {criteriaSuccess && (
            <div className="p-2 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl text-[10px] font-bold text-center animate-pulse">
              Criteria specification uploaded and set as active selection!
            </div>
          )}
        </div>
      </div>

      {/* Step 2: Ingest Candidate Resume */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
        <h3 className="text-xs font-bold mb-4 flex items-center gap-2 text-slate-800 uppercase tracking-wider">
          <Upload className="w-4 h-4 text-indigo-600" /> Step 2: Ingest Candidate Resume
        </h3>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-750 rounded-xl flex items-center gap-2 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-650" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Selected Job Opening Criteria</label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all duration-300"
              required
            >
              <option value="">-- Select Active Job Criteria --</option>
              {jobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.title} — {job.department}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Candidate Name</label>
              <input
                type="text"
                placeholder="Elon Musk"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all duration-300 placeholder:text-slate-400"
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
              <input
                type="email"
                placeholder="elon@spacex.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all duration-300 placeholder:text-slate-400"
                required
              />
            </div>
          </div>

          <div
            onDragEnter={(e) => {e.preventDefault(); setDragActive(true);}}
            onDragOver={(e) => {e.preventDefault(); setDragActive(true);}}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                const droppedFile = e.dataTransfer.files[0];
                if (droppedFile.type === "application/pdf") {
                  setFile(droppedFile);
                  setError('');
                } else {
                  setError("Only PDF formats are supported.");
                }
              }
            }}
            onClick={() => fileInputRef.current.click()}
            className={`border border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-300 ${
              dragActive
                ? "border-indigo-500 bg-indigo-50/50"
                : file
                ? "border-emerald-500 bg-emerald-50/30"
                : "border-slate-200 hover:border-slate-350 bg-slate-50 hover:bg-slate-100"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf"
              onChange={handleFileChange}
            />
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <CheckCircle className="w-8 h-8 text-emerald-600 animate-pulse" />
                <p className="text-xs font-bold text-emerald-800">{file.name}</p>
                <p className="text-[10px] text-slate-500">Click or drag again to replace</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <FileText className="w-8 h-8 text-slate-400" />
                <p className="text-xs text-slate-700 font-bold">Drag & Drop Resume PDF</p>
                <p className="text-[10px] text-slate-450">Click to upload candidate resume</p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !file || !name || !email || !selectedJobId}
            className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-indigo-600 text-white hover:opacity-90 active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-30 disabled:pointer-events-none text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Screening Candidate...
              </>
            ) : (
              "Scan Candidate"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
