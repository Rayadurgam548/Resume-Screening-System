# AI-Driven Talent Pipeline & Resume Intelligence Engine

An elite, production-grade microservices architecture designed to automate CV ingestion, perform dual-engine keyword and semantic ranking, and provide recruiters with a high-fidelity visual command dashboard. Built with a highly responsive React frontend, a Node.js Express API gateway, and a Python FastAPI analytical worker powered by Google Gemini.

---

## ⚡ Architectural Blueprint

```mermaid
graph TD
    Client[React Frontend] <-->|HTTP / Socket.io| Gateway[Node.js API Gateway]
    Gateway <-->|MongoDB Mongoose| DB[(MongoDB)]
    Gateway <-->|HTTP / Async Stream| PythonAPI[Python FastAPI Worker]
    PythonAPI <-->|SK-Learn Cosine Baseline| LocalEngine[Local ML Engine]
    PythonAPI <-->|Structured JSON SWOT| Gemini[Google Gemini API]
    Gateway -->|Nodemailer| SMTP[SMTP Email Server]
```

### Key Technical Challenges Solved
1. **CPU-Bound Non-Blocking Parser**: Offloading heavy PDF text extraction from FastAPI's main event loop using custom Python thread executors, preventing thread blockages during concurrent multi-page resume uploads.
2. **Dual-Engine Ranking Pipeline**: Hybrid evaluation leveraging TF-IDF vectorization with Cosine Similarity for fast syntax matching, followed by structured LLM parsing to detect gap domains (SWOT analysis, missing skill tags).
3. **Real-time Pipeline Broadcast**: End-to-end Socket.io connection allowing recruiters to watch live parsing progress from initial ingestion to database persistence.
4. **Automated Feedback Loop**: Nodemailer workflow triggering email drafts with exact missing skill recommendations when a candidate is updated to designated pipeline stages.

---

## 📂 Project Structure

```
ai-talent-pipeline/
├── backend-node/               # Node.js API Gateway
│   ├── src/
│   │   ├── config/             # DB & SMTP Configuration
│   │   ├── models/             # Candidate & Job Mongoose schemas
│   │   ├── routes/             # Jobs & Candidate endpoint controllers
│   │   ├── services/           # Socket.io emitter broadcasts
│   │   └── server.js           # Server application bootstrapper
│   └── package.json
│
├── microservice-python/        # Python FastAPI Processing Worker
│   ├── app/
│   │   ├── core/               # Configuration settings
│   │   ├── services/           # PDF parsing, TF-IDF matcher, Gemini API SWOT
│   │   └── main.py             # FastAPI controllers
│   └── requirements.txt
│
└── frontend-react/             # React (v19) Tailwind Recruiter Interface
    ├── src/
    │   ├── components/         # Kanban board, Dropzone, Executive dashboard
    │   ├── services/           # WebSockets client manager
    │   ├── App.jsx             
    │   └── index.css           # Premium theme variables & styles
    └── package.json
```

---

## 🚀 Setup & Execution Guide

### Prerequisite Configurations
Ensure you have Node.js (v18+), Python (v3.10+), and MongoDB running locally.

### 1. Python Worker Setup
```bash
cd microservice-python
python -m venv venv
source venv/bin/activate  # Or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
cp .env.example .env      # Add your GEMINI_API_KEY
python app/main.py
```

### 2. Node.js Gateway Setup
```bash
cd backend-node
npm install
cp .env.example .env      # Set MONGO_URI, SMTP, and worker target URLs
npm run dev
```

### 3. React Dashboard Setup
```bash
cd frontend-react
npm install
npm run dev
```

---

## 📊 Evaluation & System Metrics

| Component | Metric | Target SLA | Strategy |
|---|---|---|---|
| **PDF Extraction** | Multi-page OCR / Text | < 150ms | ThreadPoolExecutor failover |
| **Baseline Matcher** | TF-IDF Cosine | < 50ms | In-memory scipy sparse matrices |
| **Semantic Evaluator** | Gemini SWOT Payload | < 2.2s | Pydantic validated JSON schema |
| **WS Stream Sync** | Gateway to Client | < 15ms | Socket.io low latency websockets |

---

## 🛡️ License
Distributed under the MIT License. See `LICENSE` for more information.
