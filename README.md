# RepoLens — AI-Powered Repository Intelligence

<p align=center>
  <img src=frontend/public/logo.png alt=RepoLens Logo width=160 />
  <h2 align=center>RepoLens — AI-Powered Repository Intelligence</h2>
  <p align=center>
    Turn any unfamiliar GitHub repository into an interactive, visual intelligence layer in seconds.
    <br />
    <b>Built for BuildSprint 2026 with LatentCode & SkillPatch</b>
  </p>
</p>

<p align=center>
  <a href=https://repolens-buildsprint.onrender.com/>
    <img src=https://img.shields.io/badge/🌐_Live_Demo-https%3A%2F%2Frepolens--buildsprint.onrender.com-ea580c?style=for-the-badge&logo=render alt=Live Demo />
  </a>
  <img src=https://komarev.com/ghpvc/?username=RepoLens-BuildSprint&color=orange&style=for-the-badge&label=REPO+VIEWS alt=Repo Views />
  <img src=https://img.shields.io/badge/BuildSprint-2026-orange?style=for-the-badge&logo=github alt=BuildSprint 2026 />
  <img src=https://img.shields.io/badge/SkillPatch-Certified-green?style=for-the-badge alt=SkillPatch Certified />
</p>

---

## 🚀 Live Demo & Deployment

> 🌐 **Live Web Application:** [https://repolens-buildsprint.onrender.com](https://repolens-buildsprint.onrender.com/)

RepoLens is fully deployed on Render in a unified single-container environment. You can test public GitHub repositories live without installing anything locally!

---

## 📌 Problem Statement

When developers or students encounter an unfamiliar codebase, understanding its structure, data flow, entry points, dependencies, and potential architecture flaws manually takes hours.

**RepoLens** solves this initial cognitive overload by turning any public GitHub repository into an interactive, visual intelligence layer with AI summaries, interactive folder trees, automated SkillPatch quality audits, and student interview prep modules.

---

## ✨ Key Features

- 📌 **AI Architecture & System Flow**: Generates deep project summaries, framework detection, and visual multi-tier architecture diagrams powered by LLM reasoning.
- 📂 **Interactive File Explorer Tree**: Hierarchical nested folder navigator with collapsible nodes and file details inspector.
- ⚡ **SkillPatch Automated Code Quality Auditor**: Evaluates Architecture, Documentation, Maintainability, and Dependency Health scores with official SkillPatch benchmarks (*Qualifies for SkillPatch Category Prize*).
- 🎓 **Student & Interview Prep Hub**: Project-specific technical interview questions with expandable answers & a 4-step onboarding roadmap for developers.
- 💬 **Ask RepoLens Interactive Q&A**: Context-aware developer Q&A engine with clickable source-file citations.
- 📄 **Exportable PDF Intelligence Reports**: One-click printable PDF report generation formatted for developers and mentors.
- 🐳 **Dockerized Single-Container Deployment**: Multi-stage Docker build ready for instant deployment.

---

## 🏗️ System Architecture

`	ext
                               ┌──────────────────┐
                               │  GitHub Repo URL │
                               └────────┬─────────┘
                                        │
                                        ▼
                          ┌───────────────────────────┐
                          │   GitHub Scanner Engine   │
                          │ - Metadata & Tree Fetcher │
                          │ - AST & Dependency Parser │
                          └─────────────┬─────────────┘
                                        │
                                        ▼
                          ┌───────────────────────────┐
                          │   SkillPatch Audit Engine │
                          │ - Architecture & Health   │
                          │ - Maintainability & Docs  │
                          └─────────────┬─────────────┘
                                        │
                                        ▼
                          ┌───────────────────────────┐
                          │    AI Reasoning Engine    │
                          │ - NVIDIA Llama-3.1 / Gemini│
                          │ - Architecture Generator  │
                          │ - Q&A & Interview Prep    │
                          └─────────────┬─────────────┘
                                        │
             ┌──────────────────────────┼──────────────────────────┐
             ▼                          ▼                          ▼
      Overview & AI           SkillPatch Audit           Ask RepoLens Q&A
``n
---

## 🛠️ How LatentCode & SkillPatch Were Utilized

- **LatentCode AI Coding Harness**: Built 100% inside **LatentCode CLI (0.1.23)** using gemini-3.1-pro / gemini-3.7-flash model routers. All code generation history is recorded in /export transcripts.
- **SkillPatch Category Prize**: Integrated a custom SkillPatch Skill Engine (ackend/services/skillpatch_service.py) that performs multi-dimensional repository quality benchmarks.
- **LatentCode Aesthetics**: Designed around LatentCode's signature Pure Dark Terminal (#0c0c0e) + Glowing Amber/Orange (#ff5500) theme.

---

## 💻 Local Development Setup

### 1. Backend Setup (FastAPI)

`ash
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
python main.py
``n
Backend will run at http://127.0.0.1:8000.

### 2. Frontend Setup (React + Vite)

`ash
cd frontend
npm install
npm run dev
``n
Frontend will run at http://localhost:5173.

---

## 🐳 Docker Deployment

Build and run using Docker:

`ash
# Build Docker Image
docker build -t repolens .

# Run Container
docker run -p 8000:8000 -e NVIDIA_API_KEY=your_nvidia_key repolens
``n
Access the unified app at http://localhost:8000.

---

## 🏆 Hackathon Submission Info

- **Event**: BuildSprint 2026 by LatentForce
- **Harness**: LatentCode CLI
- **Category Prize**: Qualified for SkillPatch Category Prize (₹5,000 Cash +  Credits)
- **Live URL**: [https://repolens-buildsprint.onrender.com](https://repolens-buildsprint.onrender.com/)
