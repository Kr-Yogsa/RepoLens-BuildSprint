# RepoLens Docker Guide

RepoLens can be easily containerized and executed in a single unified container using Docker.

## Quick Start

### 1. Build the Docker Image

Run the following command from the project root directory:

```bash
docker build -t repolens .
```

### 2. Run the Container

Run the container and expose port `8000`. You can pass your API keys via environment variables:

```bash
docker run -p 8000:8000 \
  -e NVIDIA_API_KEY="your_nvidia_api_key_here" \
  -e GITHUB_TOKEN="your_github_token_here" \
  repolens
```

### 3. Open in Browser

Access RepoLens directly at:

```
http://localhost:8000
```

---

## How It Works

- **Stage 1 (Frontend Build)**: Uses Node.js 20 Alpine to install dependencies and compile the Vite + React frontend into static assets located in `/app/frontend/dist`.
- **Stage 2 (Production)**: Uses Python 3.11 Slim to host the FastAPI backend. FastAPI serves both the REST API endpoints (`/api/analyze`, `/api/qa`) and mounts the static frontend dist assets at the root URL (`/`).
