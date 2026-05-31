# 🎙️ VoiceRx — AI Voice Receptionist for Indian Clinics

> **Powered by Gemini 2.5 Pro + Google Cloud Speech & TTS**  
> 12 Indian Languages • 24/7 Available • Zero patient setup needed

---

## 🚀 Quick Start

### 1. Setup Environment

Copy `.env` and fill in your keys:
```bash
cp .env.example .env
```

Edit `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key         # From aistudio.google.com
GOOGLE_CLOUD_PROJECT_ID=your-gcp-project   # Your GCP project ID
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
```

**GCP APIs to enable in your project:**
- Cloud Speech-to-Text API
- Cloud Text-to-Speech API
- Generative Language API (for Gemini)

### 2. Place GCP Service Account Key

Download your GCP service account JSON and place it at:
```
Apl/service-account.json
```

### 3. Install & Run

```bash
npm run install:all   # Install all dependencies
npm run dev           # Start both server + client
```

**URLs:**
- Patient Portal: `http://localhost:5173/call/demo-clinic`
- Admin Dashboard: `http://localhost:5173/admin/demo-clinic`
- API Health: `http://localhost:3001/health`

---

## 🌐 Supported Languages

| Language | Code | Speakers |
|----------|------|---------|
| हिंदी (Hindi) | hi-IN | 600M+ |
| বাংলা (Bengali) | bn-IN | 230M+ |
| తెలుగు (Telugu) | te-IN | 82M+ |
| मराठी (Marathi) | mr-IN | 83M+ |
| தமிழ் (Tamil) | ta-IN | 77M+ |
| ગુજરાતી (Gujarati) | gu-IN | 56M+ |
| اردو (Urdu) | ur-IN | 50M+ |
| ಕನ್ನಡ (Kannada) | kn-IN | 44M+ |
| മലയാളം (Malayalam) | ml-IN | 36M+ |
| ਪੰਜਾਬੀ (Punjabi) | pa-IN | 33M+ |
| ଓଡ଼ିଆ (Odia) | or-IN | 38M+ |
| English (India) | en-IN | 125M+ |

---

## 🏗️ Architecture

```
Patient Browser
    │ WebSocket (real-time audio)
    ▼
Express + WS Server (Node.js)
    ├── GCP Speech-to-Text  ← Transcribes patient's voice
    ├── Gemini 2.5 Pro      ← Understands intent + generates response
    └── GCP Text-to-Speech  ← Speaks response back in patient's language
    │
Admin Browser (React)
    │ REST API
    └── Appointments, Clinic Config, Analytics
```

---

## ✨ Features

### Patient Experience
- 🎙️ Click mic → Speak in any Indian language
- 🤖 AI responds in same language (voice)
- 📅 Book appointments conversationally
- 🚨 Emergency detection + routing
- 📊 Real-time transcript panel
- 🌐 12 language selector

### Admin Dashboard
- 📋 Appointment management (view, confirm, cancel, complete)
- 📊 Language analytics (which languages patients call in)
- 👨‍⚕️ Doctor schedule management
- ⚙️ Clinic configuration (name, timings, services)
- 🔗 Shareable patient portal link

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React 18 + Vite |
| Backend | Node.js + Express |
| Real-time | WebSocket (ws) |
| AI Brain | Gemini 2.5 Pro/Flash |
| Speech-to-Text | GCP Cloud Speech-to-Text v2 |
| Text-to-Speech | GCP Neural2/WaveNet voices |
| Styling | Vanilla CSS (premium dark UI) |

---

## 📁 Project Structure

```
Apl/
├── .env                     # Your environment config
├── package.json             # Root (concurrent scripts)
├── server/                  # Node.js backend
│   ├── index.js             # Express + WebSocket server
│   ├── routes/
│   │   ├── appointments.js  # Appointment CRUD
│   │   ├── clinics.js       # Clinic config API
│   │   └── voice.js         # Voice + chat endpoints
│   └── services/
│       ├── geminiService.js      # Gemini 2.5 conversation
│       ├── speechService.js      # GCP STT
│       ├── ttsService.js         # GCP TTS
│       ├── conversationManager.js # Session orchestration
│       ├── clinicStore.js        # Clinic data store
│       ├── appointmentStore.js   # Appointment store
│       └── wsHandler.js          # WebSocket handler
└── client/                  # React frontend
    └── src/
        ├── pages/
        │   ├── LandingPage.jsx   # Marketing + demo
        │   ├── PatientCall.jsx   # Voice call interface
        │   └── AdminDashboard.jsx # Admin panel
        └── App.jsx               # Router
```

---

## 🔑 GCP Setup Guide

1. **Create GCP Project** or use existing
2. **Enable APIs:**
   - Go to `console.cloud.google.com`
   - Enable: Cloud Speech-to-Text API
   - Enable: Cloud Text-to-Speech API
3. **Create Service Account:**
   - IAM & Admin → Service Accounts → Create
   - Role: `Editor` or custom with Speech/TTS permissions
   - Create JSON key → Download → Place as `service-account.json`
4. **Get Gemini API Key:**
   - Go to `aistudio.google.com`
   - Create API key → Add to `.env`

---

## 🎯 Patient Call Flow

```
Patient visits /call/demo-clinic
    → Sees voice orb + language selector
    → Clicks "Tap to Call"
    → AI greets in Hindi: "नमस्ते! Sharma Clinic में आपका स्वागत है"
    → Patient says: "मुझे appointment chahiye"
    → AI: "आपका नाम क्या है?"
    → Patient: "Ramesh Kumar"
    → AI: "Dr. Sharma कल 10 बजे उपलब्ध हैं। बुक करूँ?"
    → Patient: "हाँ"
    → Appointment booked → appears in admin dashboard
```

---

*Built with ❤️ for Indian clinics | Powered by Google AI*
