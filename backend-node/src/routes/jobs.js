const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const Job = require('../models/Job');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const PYTHON_WORKER_URL = process.env.PYTHON_WORKER_URL || 'http://localhost:8000';

let memoryJobs = [
  {
    _id: '60d21b4667d0d8992e610c85',
    title: 'Lead AI Architect & Principal Engineer',
    department: 'Advanced Intelligence Group',
    description: 'Looking for a Lead AI Architect with expertise in Python, PyTorch, Large Language Models (LLMs), RAG systems, microservices design, and Node.js. Must have experience building scalable agentic systems and vector search engines.'
  },
  {
    _id: '60d21b4667d0d8992e610c86',
    title: 'Staff Frontend Developer (React 19)',
    department: 'User Experience & Core UI Team',
    description: 'Seeking a Staff Frontend Developer skilled in React.js, Tailwind CSS, WebSockets, performance optimizations, state management, and responsive layouts. Experience building interactive dashboards and Kanban flows is highly valued.'
  },
  {
    _id: '60d21b4667d0d8992e610c87',
    title: 'Cloud Full-Stack Engineer',
    department: 'Platform Scale & Operations',
    description: 'Position open for Full-Stack Engineer with knowledge of Node.js, Express, MongoDB, Docker, AWS, serverless execution pipelines, and email notification webhooks. Dockerization and microservice routing is required.'
  }
];

// Retrieve all jobs
router.get('/', async (req, res) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const jobs = await Job.find().sort({ createdAt: -1 });
      if (jobs.length === 0) {
        await Job.insertMany(memoryJobs);
        return res.json(await Job.find().sort({ createdAt: -1 }));
      }
      return res.json(jobs);
    } catch (err) {
      console.error('Mongoose fetch error, using memory:', err.message);
    }
  }
  res.json(memoryJobs);
});

// Upload and Parse a host requirement document PDF
router.post('/upload-spec', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No requirement PDF file uploaded' });
  }

  const title = req.body.title || req.file.originalname.replace('.pdf', '') || 'Uploaded Requirement Spec';
  const department = req.body.department || 'Talent Acquisition';

  try {
    // 1. Forward to Python worker to extract text
    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const pythonRes = await axios.post(`${PYTHON_WORKER_URL}/parse-resume`, form, {
      headers: { ...form.getHeaders() },
    });

    const parsedText = pythonRes.data.extracted_text;

    const newJobObj = {
      _id: new mongoose.Types.ObjectId().toString(),
      title,
      department,
      description: parsedText,
      createdAt: new Date(),
    };

    // 2. Save job spec
    if (mongoose.connection.readyState === 1) {
      const newJob = new Job({
        _id: newJobObj._id,
        title,
        department,
        description: parsedText,
      });
      await newJob.save();
    } else {
      memoryJobs.unshift(newJobObj);
    }

    res.status(201).json(newJobObj);

  } catch (error) {
    console.error('Failed to process criteria document upload:', error.message);
    res.status(500).json({ error: `Criteria parsing failed: ${error.message}` });
  }
});

// Create new manual job
router.post('/', async (req, res) => {
  const { title, department, description } = req.body;
  if (!title || !department || !description) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const newJobObj = {
    _id: new mongoose.Types.ObjectId().toString(),
    title,
    department,
    description,
    createdAt: new Date()
  };

  if (mongoose.connection.readyState === 1) {
    try {
      const newJob = new Job({ title, department, description });
      await newJob.save();
      return res.status(201).json(newJob);
    } catch (err) {
      console.error('Mongoose save failed, using memory:', err.message);
    }
  }

  memoryJobs.unshift(newJobObj);
  res.status(201).json(newJobObj);
});

module.exports = router;
