# AI DevOps Assistant 🤖⚙️

The **AI DevOps Assistant** is a full-stack, LLM-powered workflow tool designed to automate and simplify daily infrastructure tasks. Built with a fast, containerized architecture using FastAPI, React, and Redis, the assistant leverages the Gemini LLM to instantly generate production-ready Dockerfiles, Kubernetes manifests, CI/CD pipelines, and cloud deployment scripts. Rather than functioning as a generic chatbot, it uses strict prompting guardrails and ChromaDB for contextual retrieval (RAG) to ensure the AI outputs valid, structured configuration files and accurately diagnoses errors from system logs. To ensure reliability and track system health, the entire generative pipeline is instrumented with Prometheus and Grafana, providing a production-grade observability layer right out of the box.
## Architecture

```
┌─────────────────────────────────────────────────┐
│           React Frontend (Vite + JSX)            │
│  Chat · Logs · Dockerfile · Docker Ops · CI/CD  │
│  Cloud Deploy · Security Scanner · Monitoring    │
└──────────────────────┬──────────────────────────┘
                       │ HTTP / WebSocket
┌──────────────────────▼──────────────────────────┐
│          FastAPI Backend (API Gateway)           │
│  /auth  /chat  /logs  /docker  /cicd  /cloud    │
│  /security  /ws/logs  /metrics  /api/health      │
└──────┬──────────┬──────────────┬────────────────┘
       │          │              │
  ┌────▼───┐ ┌───▼──────┐ ┌────▼──────┐
  │ Redis  │ │ ChromaDB │ │Docker SDK │
  │ Cache  │ │  RAG/Vec │ │Build & Run│
  └────────┘ └──────────┘ └───────────┘
       │
  ┌────▼──────────────┐
  │ Prometheus+Grafana│
  └───────────────────┘
```

## Features

| Module | Capabilities |
|---|---|
| 💬 AI Chat | Conversational DevOps assistant with RAG + memory |
| 📋 Log Analyzer | Paste / upload / Docker container log analysis |
| 🐳 Dockerfile Gen | Language/framework-aware Dockerfile generation |
| 🚀 Optimizer | Dockerfile inefficiency detection + hardened output |
| 🔨 Docker Build | Build images from Dockerfile content via Docker SDK |
| ▶️ Docker Run | Run containers with port mapping + resource limits |
| 📡 Log Stream | Real-time WebSocket container log streaming |
| ☸️ Kubernetes | Deployment + Service + HPA manifest generation |
| 🔄 CI/CD | GitHub Actions + GitLab CI pipeline generation |
| ☁️ Cloud Deploy | AWS (ECS/EC2) + Azure (ACA/VM) deployment scripts |
| 🔐 Security | Dockerfile vulnerability scanner + hardened output |
| 📊 Monitoring | Prometheus metrics + Grafana dashboards |

## Quick Start

### 1. Prerequisites
- Docker Desktop installed and running
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### 2. Configure Environment
```bash
# Copy and edit the environment file
copy .env.example .env
# Edit .env and set your GEMINI_API_KEY
```

### 3. Start All Services
```bash
docker compose up --build
```

### 4. Access the Platform
| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Grafana | http://localhost:3000 (admin/admin) |
| Prometheus | http://localhost:9090 |

## API Reference

### Authentication
```bash
# Register
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"secret123"}'

# Login → get JWT token
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"secret123"}'
```

### Chat (with RAG)
```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"query":"How do I fix OOMKilled containers?","use_rag":true}'
```

### Log Analysis
```bash
curl -X POST http://localhost:8000/logs/analyze \
  -H "Content-Type: application/json" \
  -d '{"log_content":"ERROR: Connection refused redis:6379"}'
```

### Docker Build & Run
```bash
# Build an image
curl -X POST http://localhost:8000/docker/build \
  -H "Content-Type: application/json" \
  -d '{"dockerfile_content":"FROM python:3.11-slim\nCMD [\"python\",\"-c\",\"print(42)\"]","image_tag":"test:latest"}'

# Run a container
curl -X POST http://localhost:8000/docker/run \
  -H "Content-Type: application/json" \
  -d '{"image_tag":"test:latest","host_port":8080,"container_port":8000}'
```

### CI/CD Generation
```bash
curl -X POST http://localhost:8000/cicd/generate \
  -H "Content-Type: application/json" \
  -d '{"platform":"github-actions","app_type":"fastapi","docker_registry":"dockerhub","image_name":"myapp"}'
```

### Security Scan
```bash
curl -X POST http://localhost:8000/security/scan \
  -H "Content-Type: application/json" \
  -d '{"dockerfile_content":"FROM ubuntu:latest\nRUN apt-get install curl\nCMD [\"bash\"]"}'
```

### WebSocket Log Streaming
```js
const ws = new WebSocket('ws://localhost:8000/ws/logs/<container_id>')
ws.onmessage = e => console.log(e.data)
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key | (required) |
| `JWT_SECRET` | JWT signing secret | (change in prod!) |
| `JWT_EXPIRE_MINUTES` | Token lifetime | `60` |
| `GRAFANA_PASSWORD` | Grafana admin password | `admin` |

## Project Structure

```
docck/
├── backend/
│   ├── main.py                 # FastAPI app + all routers
│   ├── models.py               # Pydantic schemas
│   ├── requirements.txt
│   ├── Dockerfile              # Multi-stage build
│   ├── middleware/
│   │   └── auth.py             # JWT middleware
│   ├── routes/
│   │   ├── auth.py             # /auth/*
│   │   ├── chat.py             # /chat (RAG + memory)
│   │   ├── logs.py             # /logs/*
│   │   ├── docker.py           # /docker/generate
│   │   ├── docker_ops.py       # /docker/build|run|k8s
│   │   ├── cicd.py             # /cicd/generate
│   │   ├── cloud.py            # /cloud/deploy
│   │   ├── security.py         # /security/scan
│   │   └── ws.py               # /ws/logs WebSocket
│   └── services/
│       ├── llm_service.py      # All Gemini AI calls
│       ├── rag_service.py      # ChromaDB RAG
│       └── docker_build_service.py  # Docker SDK
├── frontend/
│   └── src/
│       ├── App.jsx             # Main app + auth gate
│       ├── utils.jsx           # Shared utilities
│       └── components/
│           ├── AuthScreen.jsx
│           ├── ChatTab.jsx
│           ├── LogsTab.jsx
│           ├── DockerTab.jsx
│           ├── DockerOpsTab.jsx
│           ├── CICDTab.jsx
│           ├── CloudTab.jsx
│           └── SecurityTab.jsx
├── docker-compose.yml
├── prometheus.yml
└── .env.example
```

