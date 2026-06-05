# 🩸 BloodScan AI

A production-ready edge diagnostic startup application combining WebAR, Computer Vision, Multi-Agent Clinical Diagnostics, Voice Assistant, and PWA Offline Caching.

Developed as a highly responsive web application designed for community health workers and clinicians operating in resource-constrained or remote environments.

---

## ✨ Features

### 📷 WebAR Biomarker Scanner
* **Markerless WebAR:** Uses WebRTC camera access and Three.js 3D rendering to project diagnostic value overlays directly onto physical test strips in real-time.
* **Colorimetric Computer Vision:** Measures RGB color changes at test (T-Line) and control (C-Line) marks to calculate values for Hemoglobin, Blood Glucose, and Malaria status.

### 🧠 Multi-Agent Collaborative AI Pipeline
* On scan completion, values are passed to a board of **5 diagnostic AI agents** running on **Google Gemini 2.5 Flash Lite**:
  1. **Diagnosis Agent:** Computes indicators and classifies risk.
  2. **Explanation Agent:** Translates medical jargon into plain language.
  3. **Report Agent:** Formats clinical outputs.
  4. **Recommendation Agent:** Generates nutrition and lifestyle guidelines.
  5. **Education Agent:** Synthesizes local health advisories.

### 💬 Multilingual AI Voice Assistant
* A ChatGPT-style health assistant supporting **English, Hindi, and Gujarati**.
* Real-time Speech-to-Text (STT) voice transcription and Text-to-Speech (TTS) vocal responses using high-fidelity system voices (Siri, Samantha, Google).
* Animated vocal wave visualizer showing system audio states.

### 📍 Emergency Transit Routing & Live Maps
* **GPS Geolocation:** Fetches live clinician location and centers tracking layers on Leaflet maps.
* **ICU Ambulance Routing:** Simulates routing paths from the nearest District Hospital to coordinates.
* **Acoustic Warning Synthesizer:** Programmatic dual-frequency sound siren warning system using browser Web Audio API.

### 🔌 100% Offline PWA Capabilities
* Service worker caching allows the app to load and operate with zero network connection.
* Local IndexedDB databases queue new patient registers and scans, and sync automatically to Supabase when connection resumes.

---

## 🛠️ Technology Stack

* **Frontend Framework:** React 19 + TypeScript + Vite
* **Design & Styling:** Custom CSS tokens, glassmorphism UI, Outfit/Inter typography, Stripe-style micro-animations
* **Database & Caching:** IndexedDB (local cache) + Service Workers (offline file caching)
* **API Providers:** Google Gemini 2.5 Flash Lite + Supabase Auth
* **Mapping Engine:** Leaflet JS + OpenStreetMap
* **Graphics Rendering:** Three.js 3D WebGL

---

## 🚀 Setup & Installation

### Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/priyanshu200dpsafs-pixel/BLOODSCAN_AR.git
   cd BLOODSCAN_AR
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env.local` file in the root folder:
   ```env
   # Google Gemini API Key (AI Studio: https://aistudio.google.com/)
   VITE_GEMINI_API_KEY=your_gemini_api_key_here

   # Supabase Project Credentials (https://supabase.com/)
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```
   *Note: If these keys are left empty, the application automatically runs in local simulation mode.*

4. **Start the local server:**
   ```bash
   npm run dev
   ```
   Open **[http://localhost:5174/](http://localhost:5174/)** in your browser.

---

## 🐳 Docker Deployment

The application includes a production-ready multi-stage Docker build config for easy containerized deployments.

1. **Build the Docker Image:**
   ```bash
   docker build -t bloodscan-ai .
   ```

2. **Run the Container:**
   ```bash
   docker run -d -p 8080:80 bloodscan-ai
   ```
   Open **[http://localhost:8080/](http://localhost:8080/)** to access the application.
