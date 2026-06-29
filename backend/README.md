# AI Communication Simulator — Backend Setup Guide

## Prerequisites

Install these before running the backend:

| Tool | Install | Check |
|------|---------|-------|
| Node.js (v18+) | https://nodejs.org | `node -v` |
| MongoDB (v6+) | https://www.mongodb.com/try/download/community | `mongod --version` |
| Ollama | https://ollama.ai | `ollama --version` |
| Python + Whisper | `pip install -U openai-whisper` | `whisper --help` |
| FFmpeg (for Whisper) | https://ffmpeg.org/download.html | `ffmpeg -version` |

---

## Folder Structure

```
backend/
├── server.js                  # Main Express app entry point
├── package.json
├── .env                       # Your local environment variables (git-ignored)
├── .env.example               # Template for .env
│
├── config/
│   └── db.js                  # MongoDB connection
│
├── models/
│   ├── User.js                # User schema (auth + learning profile)
│   └── Conversation.js        # Conversation + message history schema
│
├── controllers/
│   ├── authController.js      # register, login, getMe
│   ├── chatController.js      # text chat with Ollama + emotion + memory
│   ├── voiceController.js     # audio transcription + voice AI response
│   ├── roleplayController.js  # scenario parsing + persona + dynamic roleplay
│   ├── movieController.js     # movie scene practice + line evaluation
│   └── profileController.js   # user profile + XP + conversation history
│
├── routes/
│   ├── auth.js                # POST /register, /login | GET /me
│   ├── chat.js                # POST /
│   ├── voice.js               # POST /transcribe, /respond
│   ├── roleplay.js            # POST /start, /reply | GET /session/:id
│   ├── movie.js               # GET /scenes, /scene/:id | POST /start, /evaluate
│   └── profile.js             # GET /, /conversations | PUT /
│
├── middleware/
│   └── auth.js                # JWT Bearer token validation middleware
│
├── services/
│   ├── ollamaService.js       # Ollama API calls + prompt builders + memory context
│   └── whisperService.js      # Whisper CLI runner for speech-to-text
│
├── utils/
│   └── emotionEngine.js       # Keyword-based emotion detection
│
├── data/
│   └── movieScripts.js        # 5 built-in movie/dialogue scenes
│
└── uploads/
    └── audio/                 # Temporary audio file storage for Whisper
```

---

## Step-by-Step Setup

### Step 1 — Configure Environment

```bash
# The .env file was already created from .env.example
# Edit it to match your setup:
```

Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ai_comm_simulator
JWT_SECRET=change_this_to_a_long_random_string_abc123xyz789
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3
WHISPER_CLI_PATH=whisper
```

### Step 2 — Start MongoDB

```bash
# Windows: Start MongoDB as a service, or run manually:
mongod --dbpath C:\data\db

# Or use MongoDB Atlas (free tier) — paste your Atlas URI in MONGO_URI
```

### Step 3 — Start Ollama and Pull a Model

```bash
# Start Ollama server
ollama serve

# In a new terminal, pull the model (only needed once)
ollama pull llama3

# Verify it works
ollama run llama3 "Say hello in one sentence"
```

> **Alternative**: If llama3 is slow, use `mistral` (smaller, faster):
> ```bash
> ollama pull mistral
> # Then in .env: OLLAMA_MODEL=mistral
> ```

### Step 4 — Install Python Whisper (for Voice Mode)

```bash
# Install Whisper
pip install -U openai-whisper

# Install FFmpeg — download from https://ffmpeg.org/download.html
# Add ffmpeg/bin to your Windows PATH

# Test Whisper
whisper --help
```

> **Note**: If you skip Whisper setup, Voice mode won't work. All other modes function without it.

### Step 5 — Run the Backend

```bash
cd backend

# Development mode (auto-reloads on file changes)
npm run dev

# OR Production mode
npm start
```

You should see:
```
✅ Server running on http://localhost:5000
🤖 Ollama endpoint: http://localhost:11434
🗃️  MongoDB: mongodb://localhost:27017/ai_comm_simulator
✅ MongoDB connected: localhost
```

---

## API Reference

### Auth

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | `/api/auth/register` | `{name, username, email, password, preferred_language?, level?}` | No |
| POST | `/api/auth/login` | `{email, password}` | No |
| GET | `/api/auth/me` | — | Bearer Token |

### Chat

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | `/api/chat` | `{message, conversationId?}` | Bearer Token |

### Voice

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | `/api/voice/transcribe` | multipart `audio` file | Bearer Token |
| POST | `/api/voice/respond` | `{transcript, conversationId?}` | Bearer Token |

### Roleplay

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | `/api/roleplay/start` | `{scenario}` | Bearer Token |
| POST | `/api/roleplay/reply` | `{conversationId, message}` | Bearer Token |
| GET | `/api/roleplay/session/:id` | — | Bearer Token |

### Movie Mode

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/movie/scenes` | — | Bearer Token |
| GET | `/api/movie/scene/:id` | — | Bearer Token |
| POST | `/api/movie/start` | `{sceneId, userRole}` | Bearer Token |
| POST | `/api/movie/evaluate` | `{conversationId, userLine, expectedLine?, lineIndex?, actingMode?}` | Bearer Token |

### Profile

| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| GET | `/api/profile` | — | Bearer Token |
| PUT | `/api/profile` | `{name?, preferred_language?, level?}` | Bearer Token |
| GET | `/api/profile/conversations` | `?page=1&limit=10` | Bearer Token |

---

## Quick Test with curl

```bash
# 1. Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","username":"testuser","email":"test@test.com","password":"password123"}'

# 2. Login (save the token)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'

# 3. Text Chat (replace TOKEN with actual JWT)
curl -X POST http://localhost:5000/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"message":"Hello, can you help me practice English?"}'

# 4. Start Roleplay
curl -X POST http://localhost:5000/api/roleplay/start \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"scenario":"Act like my strict boss. I missed an important deadline."}'
```

---

## XP System

| Action | XP Earned |
|--------|-----------|
| Text Chat message | +1 XP |
| Voice Chat message | +2 XP |
| Roleplay exchange | +3 XP |
| Movie line evaluation | +5 XP |

| Rank | XP Required |
|------|-------------|
| 🌱 Seeds | 0 XP |
| 🌿 Sprout | 50 XP |
| 🌳 Thinker | 150 XP |
| 🗣️ Communicator | 300 XP |
| ⚡ Orator | 600 XP |
| 🏆 Master Linguist | 1000 XP |
