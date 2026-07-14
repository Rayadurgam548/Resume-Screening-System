const http = require('http');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const { initSocket } = require('./services/socket');
const Job = require('./models/Job');

const jobRoutes = require('./routes/jobs');
const candidateRoutes = require('./routes/candidates');

const app = express();
const server = http.createServer(app);

// Initialize DB and WebSockets
connectDB();
initSocket(server);

// Middleware
app.use(cors());
app.use(express.json());

// Seed sample jobs if DB is empty
const seedJobs = async () => {
  try {
    const count = await Job.countDocuments();
    if (count === 0) {
      console.log('Database empty. Seeding sample enterprise job openings...');
      await Job.insertMany([
        {
          title: 'Lead AI Architect & Principal Engineer',
          department: 'Advanced Intelligence Group',
          description: 'Looking for a Lead AI Architect with expertise in Python, PyTorch, Large Language Models (LLMs), RAG systems, microservices design, and Node.js. Must have experience building scalable agentic systems and vector search engines.'
        },
        {
          title: 'Staff Frontend Developer (React 19)',
          department: 'User Experience & Core UI Team',
          description: 'Seeking a Staff Frontend Developer skilled in React.js, Tailwind CSS, WebSockets, performance optimizations, state management, and responsive layouts. Experience building interactive dashboards and Kanban flows is highly valued.'
        },
        {
          title: 'Cloud Full-Stack Engineer',
          department: 'Platform Scale & Operations',
          description: 'Position open for Full-Stack Engineer with knowledge of Node.js, Express, MongoDB, Docker, AWS, serverless execution pipelines, and email notification webhooks. Dockerization and microservice routing is required.'
        }
      ]);
      console.log('Successfully seeded 3 enterprise job specifications.');
    }
  } catch (err) {
    console.error('Failed to seed sample jobs:', err.message);
  }
};
seedJobs();

// Routes
app.use('/api/jobs', jobRoutes);
app.use('/api/candidates', candidateRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', gateway: 'node-express' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal gateway server error' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Node Gateway Server executing on port ${PORT}`);
});
