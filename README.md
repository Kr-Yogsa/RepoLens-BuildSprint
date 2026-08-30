# RepoLens - AI-Powered Repository Intelligence

<p align=center>
  <img src=frontend/public/logo.png alt=RepoLens Logo width=140 />
  <h3 align=center>RepoLens - AI-Powered Repository Intelligence</h3>
  <p align=center>
    Turn any unfamiliar GitHub repository into an interactive, visual intelligence layer in seconds.
    <br />
    <b>Built for BuildSprint 2026 with LatentCode & SkillPatch</b>
  </p>
</p>

---

## Key Features

- **AI Architecture & System Flow**: Generates deep project summaries, framework detection, and visual multi-tier architecture diagrams using NVIDIA Llama-3.1 & Gemini LLMs.
- **Interactive File Explorer Tree**: Hierarchical nested folder navigator with collapsible nodes and file details inspector.
- **SkillPatch Code Quality Auditor**: Evaluates Architecture, Documentation, Maintainability, and Dependency Health scores with official SkillPatch badges.
- **Student & Interview Prep Hub**: Project-specific technical interview questions with expandable answers & a step-by-step onboarding roadmap for developers.
- **Ask RepoLens Interactive Q&A**: Context-aware developer Q&A engine with clickable source-file citations.
- **Dockerized Single-Container Deployment**: Multi-stage Docker build ready for instant deployment.

---

## Quick Start (Local Development)

### 1. Run Backend (FastAPI)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### 2. Run Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Quick Start (Docker)

```bash
docker build -t repolens .
docker run -p 8000:8000 -e NVIDIA_API_KEY=your_key repolens
```

---

## Hackathon Submission Info

- **Event**: BuildSprint 2026 by LatentForce
- **Harness Used**: LatentCode CLI
- **Special Category**: SkillPatch Category Prize Qualified
