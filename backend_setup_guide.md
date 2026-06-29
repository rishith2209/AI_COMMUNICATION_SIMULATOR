# 🚀 AI Communication Simulator — Backend Setup Guide (Windows)

## Overview

This backend requires the following services:

| Service | Purpose | Required? |
|---------|---------|-----------|
| **Node.js** | Runs the Express server | ✅ Yes |
| **MongoDB** | Stores users & conversations | ✅ Yes |
| **Ollama** | Local LLM for AI responses | ✅ Yes |
| **Python + Whisper** | Speech-to-text for voice mode | ⚠️ Optional |
| **FFmpeg** | Audio processing for Whisper | ⚠️ Optional |

---

## Step 1 — Install Prerequisites

### 1.1 Node.js (v18+)
- Download from: https://nodejs.org
- Choose **LTS version**
- After install, verify:
```powershell
node -v     # Should show v18.x or higher
npm -v      # Should show 9.x or higher
```

### 1.2 MongoDB
**Option A: MongoDB Atlas (Cloud — already working ✅)**
- You're already connected via Atlas — no local install needed!

**Option B: Local MongoDB**
- Download: https://www.mongodb.com/try/download/community
- Install with default options
- Start MongoDB manually:
```powershell
# Create the data directory first (one-time)
mkdir C:\data\db

# Start MongoDB server
mongod --dbpath C:\data\db
```
- Or start as a Windows Service (auto-starts on boot):
```powershell
# Run as admin
net start MongoDB
```

### 1.3 Ollama
- Download from: https://ollama.ai
- Run the installer (adds `ollama` to PATH automatically)
- Verify:
```powershell
ollama --version
```

### 1.4 Python + Whisper (Optional — for Voice Mode)
```powershell
# Install Whisper
pip install -U openai-whisper

# Verify
whisper --help
```

### 1.5 FFmpeg (Optional — required by Whisper)
- Download from: https://ffmpeg.org/download.html → Windows builds → gyan.dev
- Extract to `C:\ffmpeg`
- Add `C:\ffmpeg\bin` to Windows **PATH**:
  - Search "Environment Variables" → Edit System Environment Variables
  - Under "System Variables", find `Path` → Edit → New → `C:\ffmpeg\bin`
- Verify:
```powershell
ffmpeg -version
```

---

## Step 2 — Configure the .env File

Located at: `backend\.env`

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB — use your Atlas URI or local
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/ai_comm_simulator

# JWT Secret (keep this secret!)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_abc123xyz789

# JWT Expiry
JWT_EXPIRES_IN=7d

# Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3

# Whisper (skip if not using voice mode)
WHISPER_MODE=cli
WHISPER_CLI_PATH=whisper
```

> [!IMPORTANT]
> Never commit your `.env` file to git. It's already listed in `.gitignore`.

---

## Step 3 — Install Node Dependencies

```powershell
# Navigate to backend folder
cd c:\Users\ksree\.gemini\antigravity\scratch\ai-comm-simulator\backend

# Install all packages
npm install
```

---

## Step 4 — Start Ollama

Open a **new terminal** and run:

```powershell
# Start the Ollama server (keep this terminal open)
ollama serve
```

Then in **another terminal**, pull a model (one-time only):

```powershell
# Pull llama3 (~4GB download)
ollama pull llama3

# OR use mistral (smaller, faster, ~4GB)
ollama pull mistral
# If using mistral, update .env: OLLAMA_MODEL=mistral

# Test it works
ollama run llama3 "Say hello in one sentence"
```

> [!TIP]
> Ollama runs on `http://localhost:11434`. Keep the `ollama serve` terminal open while using the app.

---

## Step 5 — Run the Backend

```powershell
cd c:\Users\ksree\.gemini\antigravity\scratch\ai-comm-simulator\backend

# Development mode (auto-reloads on file changes) — RECOMMENDED
npm run dev

# OR Production mode (no auto-reload)
npm start
```

You should see:
```
✅ Server running on http://localhost:5000
🤖 Ollama endpoint: http://localhost:11434
🗃️  MongoDB: mongodb+srv://...
✅ MongoDB connected: ac-1z...
```

---

## Step 6 — Test APIs with Postman

### Setup Postman
1. Download Postman: https://www.postman.com/downloads/
2. Create a new **Collection** named `AI Comm Simulator`
3. Set **Base URL** variable: `http://localhost:5000`

---

### 🔐 Auth APIs (No token needed)

#### Register a User
```
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Test User",
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123",
  "preferred_language": "English",
  "level": "beginner"
}
```
**Response:** Returns `token` (JWT) — **save this!**

#### Login
```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "password123"
}
```
**Response:** Returns `token`

#### Get My Profile
```
GET http://localhost:5000/api/auth/me
Authorization: Bearer <your_token_here>
```

---

### 💬 Chat API (Token required)

> [!IMPORTANT]
> For all protected routes, add this header in Postman:
> `Authorization: Bearer <paste_your_token_here>`

#### Send a Chat Message
```
POST http://localhost:5000/api/chat
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "Hello! Can you help me practice speaking English?"
}
```

---

### 🎭 Roleplay API

#### Start a Roleplay Scenario
```
POST http://localhost:5000/api/roleplay/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "scenario": "Act like a strict job interviewer. I'm applying for a software developer role."
}
```
**Response:** Returns `conversationId` — save it for the next call

#### Continue Roleplay
```
POST http://localhost:5000/api/roleplay/reply
Authorization: Bearer <token>
Content-Type: application/json

{
  "conversationId": "<id_from_above>",
  "message": "I have 3 years of experience in React and Node.js."
}
```

---

### 🎬 Movie Mode API

#### List All Scenes
```
GET http://localhost:5000/api/movie/scenes
Authorization: Bearer <token>
```

#### Start a Movie Scene
```
POST http://localhost:5000/api/movie/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "sceneId": "<scene_id_from_list>",
  "userRole": "character_name"
}
```

---

### 👤 Profile API

#### Get My Profile + XP
```
GET http://localhost:5000/api/profile
Authorization: Bearer <token>
```

#### Get Conversation History
```
GET http://localhost:5000/api/profile/conversations?page=1&limit=10
Authorization: Bearer <token>
```

---

### 🏥 Health Check (No token needed)
```
GET http://localhost:5000/api/health
```
**Expected response:**
```json
{
  "status": "ok",
  "message": "AI Communication Simulator API is running",
  "timestamp": "2026-04-05T..."
}
```

---

## Postman Tips

1. **Save the JWT token as a variable:**
   - After login, copy the token
   - Go to Collection → Variables → add `token` variable
   - Use `{{token}}` in Authorization header instead of pasting every time

2. **Auto-save token:** In the Login request → Tests tab, add:
```javascript
const res = pm.response.json();
pm.collectionVariables.set("token", res.token);
```
Now every login auto-saves the token!

---

## XP Progression System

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

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `MongoDB authentication failed` | Check username/password in `.env` MONGO_URI |
| `Cannot connect to Ollama` | Run `ollama serve` in a separate terminal |
| `whisper: command not found` | Run `pip install -U openai-whisper` |
| `EADDRINUSE: port 5000` | Another process is using port 5000. Kill it or change `PORT` in `.env` |
| `JWT malformed` | Make sure you paste the full token, including no spaces |
