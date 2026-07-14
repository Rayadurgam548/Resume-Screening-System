import React from 'react';
import { Users, UserCheck, Award, Loader2 } from 'lucide-react';

export default function Dashboard({ candidates, activeUploads }) {
  const totalCandidates = candidates.length;
  const shortlisted = candidates.filter(c => c.pipelineStage === 'Shortlisted').length;
  const screening = candidates.filter(c => c.pipelineStage === 'Screening').length;
  const rejected = candidates.filter(c => c.pipelineStage === 'Rejected').length;

  const averageScore = totalCandidates > 0
    ? Math.round(candidates.reduce((acc, c) => acc + (c.baselineScore || 0), 0) / totalCandidates)
    : 0;

  return (
    <div className="space-y-6">
      {/* Real-time Processing Queue Feed */}
      {activeUploads.length > 0 && (
        <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 animate-pulse">
          <h4 className="text-xs font-bold text-indigo-700 flex items-center gap-2 mb-3 uppercase tracking-wider">
            <Loader2 className="w-4 h-4 animate-spin" /> Live Candidate Processing Queue
          </h4>
          <div className="space-y-3">
            {activeUploads.map((up) => (
              <div key={up.id} className="bg-white p-3 rounded-lg border border-slate-100 text-xs shadow-sm">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-slate-800">{up.name} ({up.filename})</span>
                  <span className="text-indigo-600 font-extrabold">{up.progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-1.5 transition-all duration-300"
                    style={{ width: `${up.progress}%` }}
                  ></div>
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">{up.status || 'Queued...'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Ingested */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Ingested Files</span>
            <span className="text-2xl font-extrabold text-slate-800">{totalCandidates}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600">
            <Users className="w-4 h-4" />
          </div>
        </div>

        {/* Screening */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">In Screening</span>
            <span className="text-2xl font-extrabold text-slate-800">{screening}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-violet-50 text-violet-600">
            <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
          </div>
        </div>

        {/* Shortlisted */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Shortlisted</span>
            <span className="text-2xl font-extrabold text-emerald-600">{shortlisted}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>

        {/* Score Baseline */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Avg Match Score</span>
            <span className="text-2xl font-extrabold text-slate-800">{averageScore}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
            <Award className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Quick Visuals Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h4 className="text-xs font-bold text-slate-700 mb-3 uppercase tracking-wider">Pipeline Flow Distribution</h4>
        <div className="flex gap-1 h-3 rounded-full overflow-hidden bg-slate-100">
          <div
            title={`Shortlisted: ${shortlisted}`}
            style={{ width: `${totalCandidates > 0 ? (shortlisted / totalCandidates) * 100 : 0}%` }}
            className="bg-emerald-500 transition-all"
          ></div>
          <div
            title={`Screening: ${screening}`}
            style={{ width: `${totalCandidates > 0 ? (screening / totalCandidates) * 100 : 0}%` }}
            className="bg-indigo-500 transition-all"
          ></div>
          <div
            title={`Rejected: ${rejected}`}
            style={{ width: `${totalCandidates > 0 ? (rejected / totalCandidates) * 100 : 0}%` }}
            className="bg-rose-500 transition-all"
          ></div>
          <div
            title={`Inbox/Others: ${totalCandidates - shortlisted - screening - rejected}`}
            style={{
              width: `${
                totalCandidates > 0
                  ? ((totalCandidates - shortlisted - screening - rejected) / totalCandidates) * 100
                  : 0
              }%`,
            }}
            className="bg-slate-300 transition-all"
          ></div>
        </div>
        <div className="flex gap-4 mt-3 text-[10px] text-slate-500 font-semibold">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block"></span> Shortlisted ({shortlisted})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500 block"></span> In Screening ({screening})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 block"></span> Rejected ({rejected})</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-300 block"></span> Pending/Inbox ({totalCandidates - shortlisted - screening - rejected})</span>
        </div>
      </div>
    </div>
  );
}
