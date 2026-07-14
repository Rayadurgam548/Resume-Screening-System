import React, { useState, useEffect } from 'react';
import { Brain, Cpu } from 'lucide-react';
import axios from 'axios';
import { initiateSocketConnection, subscribeToProgress, subscribeToGlobalPipelineUpdates } from './services/socket';
import UploadZone from './components/UploadZone';
import KanbanBoard from './components/KanbanBoard';
import Dashboard from './components/Dashboard';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:5000';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [activeUploads, setActiveUploads] = useState([]);

  // Load Job specifications and Candidates from database
  const fetchData = async () => {
    try {
      const [jobsRes, candidatesRes] = await Promise.all([
        axios.get(`${GATEWAY_URL}/api/jobs`),
        axios.get(`${GATEWAY_URL}/api/candidates`)
      ]);
      setJobs(jobsRes.data);
      setCandidates(candidatesRes.data);
    } catch (error) {
      console.error("Initialization failure. Verify Node Express gateway is running.", error);
    }
  };

  useEffect(() => {
    fetchData();

    // Setup WebSockets progress connection
    initiateSocketConnection();

    // Listen to personal upload progress streams
    subscribeToProgress((err, data) => {
      if (data) {
        setActiveUploads((prev) => {
          const index = prev.findIndex((u) => u.id === data.candidateId);
          if (index > -1) {
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              progress: data.progress,
              status: data.status,
            };
            // Remove from progress list once it reaches 100%
            if (data.progress === 100) {
              setTimeout(() => {
                setActiveUploads((curr) => curr.filter((u) => u.id !== data.candidateId));
                fetchData(); // Reload updated candidate list
              }, 1200);
            }
            return updated;
          }
          return prev;
        });
      }
    });

    // Listen to global changes
    subscribeToGlobalPipelineUpdates((err, data) => {
      if (data && data.progress === 100) {
        fetchData();
      }
    });
  }, []);

  const handleUploadStart = (candidateId, candidateName, fileName) => {
    setActiveUploads((prev) => [
      ...prev,
      {
        id: candidateId,
        name: candidateName,
        filename: fileName,
        progress: 10,
        status: 'Candidate registered. Queueing engine pipeline...',
      },
    ]);
  };

  const handleStageUpdate = (updatedCandidate) => {
    setCandidates((prev) =>
      prev.map((c) => (c._id === updatedCandidate._id ? updatedCandidate : c))
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Top Banner Navigation (White back) */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl shadow-md text-white">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-800">
              AI Recruiter Intelligence Engine
            </h1>
            <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase block">
              Enterprise Talent Screening Pipeline
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-xl">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> Live Connection Active
        </div>
      </header>

      {/* Main Single-Screen Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Collection & Diagnostics */}
        <section className="space-y-6 lg:col-span-1">
          {/* Collect Details Form & Dropzone */}
          <UploadZone
            jobs={jobs}
            onUploadStart={handleUploadStart}
            onJobCreated={(newJob) => setJobs((prev) => [newJob, ...prev])}
          />

          {/* System Diagnostics status panel */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5 uppercase tracking-wider">
                <Cpu className="w-4 h-4 text-indigo-600" /> AI Pipeline Specs
              </h4>
              <div className="space-y-3 text-xs text-slate-600">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span>Parser Engine</span>
                  <span className="text-slate-800 font-bold">PyPDF2 (Non-Blocking)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span>Match Score Engine</span>
                  <span className="text-slate-800 font-bold">TF-IDF Similarity</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span>Deep Semantic SWOT</span>
                  <span className="text-indigo-600 font-bold">Gemini 1.5 Flash</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Data Cache Store</span>
                  <span className="text-slate-800 font-bold">MongoDB Mongoose</span>
                </div>
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 mt-4 text-[11px] leading-relaxed text-slate-500">
              <span className="font-semibold text-slate-700 block mb-1">Recruitment Flow:</span>
              Resumes undergo syntactic keyword matching first, then deep SWOT review. Gaps are detailed in candidate email drafts.
            </div>
          </div>
        </section>

        {/* Right Column: Metrics & Pipeline Kanban Board */}
        <section className="lg:col-span-2 space-y-6">
          {/* Executive Stats & Live progress tracker */}
          <Dashboard candidates={candidates} activeUploads={activeUploads} />

          {/* Kanban Selection Board */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <KanbanBoard
              candidates={candidates}
              onStageUpdate={handleStageUpdate}
              onRefresh={fetchData}
            />
          </div>
        </section>

      </main>
    </div>
  );
}
