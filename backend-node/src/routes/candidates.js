const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const mongoose = require('mongoose');
const FormData = require('form-data');
const Candidate = require('../models/Candidate');
const Job = require('../models/Job');
const { emitProgress } = require('../services/socket');
const { sendCandidateUpdate } = require('../config/mailer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const PYTHON_WORKER_URL = process.env.PYTHON_WORKER_URL || 'http://localhost:8000';

// In-memory Candidates collection
let memoryCandidates = [];

// Retrieve all candidates
router.get('/', async (req, res) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const candidates = await Candidate.find().populate('jobId').sort({ createdAt: -1 });
      return res.json(candidates);
    } catch (err) {
      console.error('Mongoose candidates fetch failed, reading memory:', err.message);
    }
  }

  // Populate references for memory candidates using mock jobs list
  const populated = memoryCandidates.map(c => {
    const mockJobs = [
      { _id: '60d21b4667d0d8992e610c85', title: 'Lead AI Architect & Principal Engineer', department: 'Advanced Intelligence Group' },
      { _id: '60d21b4667d0d8992e610c86', title: 'Staff Frontend Developer (React 19)', department: 'User Experience & Core UI Team' },
      { _id: '60d21b4667d0d8992e610c87', title: 'Cloud Full-Stack Engineer', department: 'Platform Scale & Operations' }
    ];
    const foundJob = mockJobs.find(j => j._id === c.jobId) || { _id: c.jobId, title: 'Position Spec', department: 'Development' };
    return { ...c, jobId: foundJob };
  });

  res.json(populated);
});

// Update pipeline stage manually
router.patch('/:id/stage', async (req, res) => {
  const { pipelineStage } = req.body;
  if (!pipelineStage) {
    return res.status(400).json({ error: 'pipelineStage is required' });
  }

  if (mongoose.connection.readyState === 1) {
    try {
      const candidate = await Candidate.findByIdAndUpdate(
        req.params.id,
        { pipelineStage },
        { new: true }
      ).populate('jobId');

      if (candidate) {
        const emailStatus = pipelineStage === 'Shortlisted' ? 'Shortlist' : 'Reject';
        sendCandidateUpdate(
          candidate.email,
          candidate.name,
          candidate.jobId.title,
          emailStatus,
          candidate.baselineScore,
          candidate.semanticReport?.swot?.weaknesses || []
        ).catch(err => console.error('Auto-email error:', err.message));
        
        return res.json(candidate);
      }
    } catch (err) {
      console.error('Mongoose stage patch error, patching in-memory:', err.message);
    }
  }

  // Memory candidate update
  const candIdx = memoryCandidates.findIndex(c => c._id === req.params.id);
  if (candIdx > -1) {
    memoryCandidates[candIdx].pipelineStage = pipelineStage;
    const cand = memoryCandidates[candIdx];
    
    const mockJobs = [
      { _id: '60d21b4667d0d8992e610c85', title: 'Lead AI Architect & Principal Engineer' },
      { _id: '60d21b4667d0d8992e610c86', title: 'Staff Frontend Developer (React 19)' },
      { _id: '60d21b4667d0d8992e610c87', title: 'Cloud Full-Stack Engineer' }
    ];
    const job = mockJobs.find(j => j._id === cand.jobId) || { title: 'Position Spec' };

    // Trigger email update
    sendCandidateUpdate(
      cand.email,
      cand.name,
      job.title,
      pipelineStage === 'Shortlisted' ? 'Shortlist' : 'Reject',
      cand.baselineScore,
      cand.semanticReport?.swot?.weaknesses || []
    ).catch(err => console.error('Auto-email error:', err.message));

    return res.json({ ...cand, jobId: job });
  }

  res.status(404).json({ error: 'Candidate profile not found' });
});

// Upload and analyze Candidate PDF resume
router.post('/upload', upload.single('resume'), async (req, res) => {
  const { name, email, jobId } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'No resume PDF file uploaded' });
  }
  if (!name || !email || !jobId) {
    return res.status(400).json({ error: 'Missing name, email, or jobId fields' });
  }

  const candidateId = new mongoose.Types.ObjectId().toString();

  // Find job description spec (for memory or mongoose)
  let jobDesc = "Expertise in fullstack engineering & cloud operations.";
  let jobTitle = "Enterprise Engineer";

  const mockJobs = [
    { _id: '60d21b4667d0d8992e610c85', title: 'Lead AI Architect & Principal Engineer', description: 'Looking for a Lead AI Architect with expertise in Python, PyTorch, Large Language Models (LLMs), RAG systems, microservices design, and Node.js.' },
    { _id: '60d21b4667d0d8992e610c86', title: 'Staff Frontend Developer (React 19)', description: 'Seeking a Staff Frontend Developer skilled in React.js, Tailwind CSS, WebSockets, performance optimizations, state management, and responsive layouts.' },
    { _id: '60d21b4667d0d8992e610c87', title: 'Cloud Full-Stack Engineer', description: 'Position open for Full-Stack Engineer with knowledge of Node.js, Express, MongoDB, Docker, AWS, serverless execution pipelines.' }
  ];

  const foundMockJob = mockJobs.find(j => j._id === jobId);
  if (foundMockJob) {
    jobDesc = foundMockJob.description;
    jobTitle = foundMockJob.title;
  }

  const newCand = {
    _id: candidateId,
    name,
    email,
    jobId,
    pipelineStage: 'Inbox',
    processingProgress: 10,
    createdAt: new Date(),
    baselineScore: 0,
    semanticReport: null
  };

  if (mongoose.connection.readyState === 1) {
    try {
      const job = await Job.findById(jobId);
      if (job) {
        jobDesc = job.description;
        jobTitle = job.title;
      }
      const dbCand = new Candidate({
        _id: candidateId,
        name,
        email,
        jobId,
        pipelineStage: 'Inbox',
        processingProgress: 10,
      });
      await dbCand.save();
    } catch (err) {
      console.error('Mongoose save failed, using memory:', err.message);
      memoryCandidates.unshift(newCand);
    }
  } else {
    memoryCandidates.unshift(newCand);
  }

  // Respond immediately with candidate ID to start the Socket stream
  res.status(202).json({
    message: 'Ingestion initiated',
    candidateId,
  });

  // Background Async Processing Engine Pipeline
  (async () => {
    try {
      emitProgress(candidateId, 25, 'Reading PDF bytes & forwarding stream...');

      const form = new FormData();
      form.append('file', req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype,
      });
      form.append('job_description', jobDesc);

      emitProgress(candidateId, 50, 'Extracting text and computing cosine baseline similarity...');

      const response = await axios.post(`${PYTHON_WORKER_URL}/analyze-pipeline`, form, {
        headers: {
          ...form.getHeaders(),
        },
      });

      emitProgress(candidateId, 80, 'Running SWOT semantic intelligence review...');

      const { extracted_text, scores, semantic_report } = response.data;

      let autoStage = 'Inbox';
      if (semantic_report.recommendation_status === 'Shortlist' || semantic_report.recommendation_status === 'Interview') {
        autoStage = 'Screening';
      } else if (semantic_report.recommendation_status === 'Reject') {
        autoStage = 'Rejected';
      }

      if (mongoose.connection.readyState === 1) {
        const dbC = await Candidate.findById(candidateId);
        if (dbC) {
          dbC.parsedText = extracted_text;
          dbC.baselineScore = scores.baseline_similarity;
          dbC.semanticReport = semantic_report;
          dbC.pipelineStage = autoStage;
          dbC.processingProgress = 100;
          await dbC.save();
        }
      } else {
        const idx = memoryCandidates.findIndex(c => c._id === candidateId);
        if (idx > -1) {
          memoryCandidates[idx].parsedText = extracted_text;
          memoryCandidates[idx].baselineScore = scores.baseline_similarity;
          memoryCandidates[idx].semanticReport = semantic_report;
          memoryCandidates[idx].pipelineStage = autoStage;
          memoryCandidates[idx].processingProgress = 100;
        }
      }

      emitProgress(candidateId, 100, 'Processing complete! Pipeline updated.');

      if (autoStage === 'Rejected') {
        sendCandidateUpdate(
          email,
          name,
          jobTitle,
          'Reject',
          scores.baseline_similarity,
          semantic_report.swot.weaknesses
        ).catch(err => console.error('Auto-email error on upload:', err.message));
      }

    } catch (pipelineError) {
      console.error('Asynchronous candidate parsing failed:', pipelineError.message);
      
      const failReport = {
        match_justification: `Pipeline Error: ${pipelineError.message}`,
        swot: { strengths: [], weaknesses: ['Processing failed'], opportunities: [], threats: [] },
        missing_skills: [],
        suggested_role_level: 'Undetermined',
        recommendation_status: 'Review'
      };

      if (mongoose.connection.readyState === 1) {
        try {
          await Candidate.findByIdAndUpdate(candidateId, {
            processingProgress: 0,
            pipelineStage: 'Inbox',
            semanticReport: failReport
          });
        } catch (e) {}
      } else {
        const idx = memoryCandidates.findIndex(c => c._id === candidateId);
        if (idx > -1) {
          memoryCandidates[idx].processingProgress = 0;
          memoryCandidates[idx].pipelineStage = 'Inbox';
          memoryCandidates[idx].semanticReport = failReport;
        }
      }
      
      emitProgress(candidateId, 0, 'Parsing pipeline encountered an error.');
    }
  })();
});

module.exports = router;
