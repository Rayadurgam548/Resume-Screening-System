import React, { useState } from 'react';
import { Mail, CheckCircle2, Award, ClipboardList, RefreshCw, X, FileMinus, Star, Layers } from 'lucide-react';
import axios from 'axios';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:5000';

const STAGES = ['Inbox', 'Screening', 'Shortlisted', 'Interviewing', 'Rejected'];

const STAGE_GLOWS = {
  Inbox: 'border-slate-200 focus-within:border-slate-350',
  Screening: 'border-slate-200 focus-within:border-indigo-400',
  Shortlisted: 'border-slate-200 focus-within:border-emerald-400',
  Interviewing: 'border-slate-200 focus-within:border-indigo-400',
  Rejected: 'border-slate-200 focus-within:border-rose-400'
};

export default function KanbanBoard({ candidates, onStageUpdate, onRefresh }) {
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [draggedOverStage, setDraggedOverStage] = useState(null);

  const handleDragStart = (e, candidateId) => {
    e.dataTransfer.setData('candidateId', candidateId);
  };

  const handleDragOver = (e, stage) => {
    e.preventDefault();
    setDraggedOverStage(stage);
  };

  const handleDragLeave = () => {
    setDraggedOverStage(null);
  };

  const handleDrop = async (e, targetStage) => {
    setDraggedOverStage(null);
    const candidateId = e.dataTransfer.getData('candidateId');
    if (!candidateId) return;

    try {
      const response = await axios.patch(`${GATEWAY_URL}/api/candidates/${candidateId}/stage`, {
        pipelineStage: targetStage,
      });
      if (onStageUpdate) {
        onStageUpdate(response.data);
      }
    } catch (err) {
      console.error("Failed to move candidate:", err.message);
    }
  };

  return (
    <div className="space-y-6 bg-white">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
            <Layers className="w-4 h-4 text-indigo-600" /> Recruitment Funnel Board
          </h3>
          <p className="text-[10px] text-slate-450">Drag and drop candidates to progress their stages</p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 text-xs font-bold rounded-xl text-slate-650 transition-all duration-300 active:scale-95 shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reload Funnel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const stageCandidates = candidates.filter((c) => c.pipelineStage === stage);
          const isDraggingOver = draggedOverStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, stage)}
              className={`bg-slate-50/70 border rounded-2xl p-3 min-w-[210px] flex flex-col min-h-[480px] transition-all duration-300 ${
                isDraggingOver ? 'border-indigo-500 bg-indigo-50/30 scale-[1.01]' : STAGE_GLOWS[stage]
              }`}
            >
              {/* Stage Header */}
              <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-700 uppercase tracking-widest">{stage}</span>
                <span className="px-2 py-0.5 text-[9px] font-extrabold bg-slate-200/60 text-slate-600 rounded-lg">
                  {stageCandidates.length}
                </span>
              </div>

              {/* Candidates container */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[440px] pr-1">
                {stageCandidates.map((c) => (
                  <div
                    key={c._id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, c._id)}
                    onClick={() => setSelectedCandidate(c)}
                    className="p-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-350 rounded-xl cursor-pointer transition-all duration-300 active:scale-95 group relative overflow-hidden shadow-sm hover:shadow-md"
                  >
                    {/* Visual match line badge on the side of the card */}
                    <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${
                      c.baselineScore >= 70 ? 'bg-emerald-500' : c.baselineScore >= 40 ? 'bg-amber-500' : 'bg-red-500'
                    }`}></div>

                    <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-indigo-650 transition duration-300 pl-1">{c.name}</h4>
                    <p className="text-[10px] text-slate-500 truncate mb-2.5 pl-1">{c.jobId?.title || 'System Spec'}</p>
                    
                    <div className="flex items-center justify-between mt-1 pl-1">
                      <span className={`text-[9px] px-2 py-0.5 rounded font-extrabold tracking-wide ${
                        c.baselineScore >= 70
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50'
                          : c.baselineScore >= 40
                          ? 'bg-amber-50 text-amber-700 border border-amber-200/50'
                          : 'bg-red-50 text-red-700 border border-red-200/50'
                      }`}>
                        {c.baselineScore}% Match
                      </span>

                      {c.semanticReport?.recommendation_status && (
                        <span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">
                          {c.semanticReport.recommendation_status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {stageCandidates.length === 0 && (
                  <div className="h-full flex items-center justify-center border border-dashed border-slate-300/60 rounded-xl p-6 text-slate-400 text-center text-[10px]">
                    Drag cards here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Candidate Detailed Review Drawer Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in fade-in zoom-in duration-300">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <div>
                <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-150 text-[9px] font-extrabold uppercase tracking-widest text-indigo-700 rounded-lg">Reviewing Candidate</span>
                <h3 className="text-base font-bold text-slate-800 mt-1">{selectedCandidate.name}</h3>
                <p className="text-[10px] text-slate-550 flex items-center gap-1 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {selectedCandidate.email}
                </p>
              </div>
              <button
                onClick={() => setSelectedCandidate(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-all duration-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Job Specification Details */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest">Target Role</span>
                  <h4 className="text-xs font-bold text-slate-800">{selectedCandidate.jobId?.title}</h4>
                  <p className="text-[10px] text-slate-500">{selectedCandidate.jobId?.department} Department</p>
                </div>
                <div className="flex gap-4">
                  <div className="bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-center min-w-[70px] shadow-sm">
                    <span className="text-[8px] text-slate-450 uppercase tracking-widest block font-semibold mb-0.5">Match Index</span>
                    <span className="text-sm font-extrabold text-indigo-600">{selectedCandidate.baselineScore}%</span>
                  </div>
                  <div className="bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-center min-w-[70px] shadow-sm">
                    <span className="text-[8px] text-slate-450 uppercase tracking-widest block font-semibold mb-0.5">Seniority</span>
                    <span className="text-sm font-extrabold text-violet-600">
                      {selectedCandidate.semanticReport?.suggested_role_level || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Justification summary */}
              {selectedCandidate.semanticReport?.match_justification && (
                <div className="space-y-1.5">
                  <h5 className="text-[10px] font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                    <ClipboardList className="w-4 h-4 text-indigo-600" /> Candidate Fit Review
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-150">
                    {selectedCandidate.semanticReport.match_justification}
                  </p>
                </div>
              )}

              {/* SWOT Matrix Analysis */}
              {selectedCandidate.semanticReport?.swot && (
                <div className="space-y-3">
                  <h5 className="text-[10px] font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                    <Star className="w-4 h-4 text-violet-600" /> SWOT Analysis Matrix
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Strengths */}
                    <div className="p-3 bg-emerald-50/30 border border-emerald-100 rounded-xl">
                      <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-widest block mb-2">Strengths</span>
                      <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1.5">
                        {selectedCandidate.semanticReport.swot.strengths.map((str, idx) => (
                          <li key={idx}>{str}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Weaknesses */}
                    <div className="p-3 bg-rose-50/30 border border-rose-100 rounded-xl">
                      <span className="text-[9px] font-bold text-rose-700 uppercase tracking-widest block mb-2">Weaknesses / Gaps</span>
                      <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1.5">
                        {selectedCandidate.semanticReport.swot.weaknesses.map((wk, idx) => (
                          <li key={idx}>{wk}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Opportunities */}
                    <div className="p-3 bg-amber-50/30 border border-amber-100 rounded-xl">
                      <span className="text-[9px] font-bold text-amber-700 uppercase tracking-widest block mb-2">Opportunities</span>
                      <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1.5">
                        {selectedCandidate.semanticReport.swot.opportunities.map((op, idx) => (
                          <li key={idx}>{op}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Threats */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest block mb-2">Threats / Risks</span>
                      <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1.5">
                        {selectedCandidate.semanticReport.swot.threats.map((th, idx) => (
                          <li key={idx}>{th}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Missing Core Skills */}
              {selectedCandidate.semanticReport?.missing_skills && (
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                    <FileMinus className="w-4 h-4 text-amber-600" /> Missing Core Requirements
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCandidate.semanticReport.missing_skills.length > 0 ? (
                      selectedCandidate.semanticReport.missing_skills.map((skill, index) => (
                        <span key={index} className="px-2.5 py-1 bg-red-50 border border-red-100 text-red-700 rounded-lg text-[9px] font-bold tracking-wide">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg font-bold">
                        Full technical fit. No gaps detected.
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-end gap-3">
              <button
                onClick={() => setSelectedCandidate(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition duration-300"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
