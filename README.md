# 🎯 CV analysis with AI

An AI-powered CV analysis tool built with Node.js + Express on the backend and vanilla HTML/CSS/JS on the frontend. Powered by **Hugging Face**.

---

## ✨ Features

- **PDF Upload** — Drag & drop or click to upload any text-based PDF
- **AI Analysis** — Hugging Face reviews your CV and returns structured insights
- **Score Card** — Animated 0-100 score with color feedback
- **Skills Detection** — Technical & soft skills extracted automatically
- **Strengths & Weaknesses** — Honest, specific feedback
- **Actionable Recommendations** — Concrete steps to improve
- **Job Suggestions** — Roles you'd be suited for
- **Missing Sections** — What's absent from your CV
- **Job Search** — Find matching job offers from Indeed, LinkedIn, Glassdoor
- **Beautiful UI** — Premium SaaS-quality interface

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:

#### Required: Hugging Face API Key
```
HF_TOKEN=hf_...
```
Get your Hugging Face API key at: https://huggingface.co/settings/tokens

#### Optional: Job Search API Key (for real job offers)
```
RAPIDAPI_KEY=your_rapidapi_key_here
```
Get your RapidAPI key at: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch

**Without RAPIDAPI_KEY**: The app will show mock job data  
**With RAPIDAPI_KEY**: Real job offers from Indeed, LinkedIn, Glassdoor, etc.

### 3. Start the server

```bash
npm start
```

Open http://localhost:3001 in your browser.

### (Optional) Development mode with auto-reload

```bash
npm run dev
```

---

## 📁 Project Structure

```
smartcv-analyzer/
├── server.js              # Express server + routes
├── services/
│   └── ai.js              # Hugging Face AI service
├── public/
│   ├── index.html         # Frontend HTML
│   ├── style.css          # Styles (design system)
│   └── script.js          # Frontend logic
├── .env.example           # Environment variable template
├── .env                   # Your API key (never commit!)
├── package.json
└── README.md
```

---

## 🔐 Security

- API key stored in `.env` — never exposed to the frontend
- Files stored in memory only — never written to disk
- PDF size limited to 10MB
- Only PDF MIME types accepted

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| File Upload | Multer (memory storage) |
| PDF Parsing | pdf-parse |
| AI | Hugging Face Inference API |
| Frontend | Vanilla HTML + CSS + JS |
| Fonts | Instrument Serif + DM Sans |

---

## 📝 Notes

- Works best with text-based PDFs (not scanned images)
- CV text is limited to 4000 characters for analysis
- The app does **not** store or log any CV content
