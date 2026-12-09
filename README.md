# Mailcraft — AI Email Generator

One React codebase, three surfaces: a responsive **web app**, a **Chrome extension popup** (420×600), and a **Gmail / Outlook inline drawer**. A **Spring Boot (Maven)** backend proxies Gemini so API keys can stay server-side.

```
mailcraft/
├── backend/    Spring Boot 3 · Java 17 · Maven  → SSE streaming proxy for Gemini
└── frontend/   React 18 · TypeScript · Vite · Tailwind · Framer Motion
```

## 1. Run the backend (optional)

The backend is what talks to Gemini; the app needs it for real AI answers (Demo mode works without it).

Put your key in `backend/.env` (git-ignored; template in `backend/.env.example`):

```
GEMINI_API_KEY=your_key_here
```

```bash
cd backend
mvn spring-boot:run                 # http://localhost:8080
```

Or start everything at once with `./start.sh` (macOS/Linux) or `start.bat` (Windows).

## 2. Run the web app

```bash
cd frontend
npm install
npm run dev                         # http://localhost:5173
npm run build                       # → dist/
```

To reply to a received message, choose **Reply to email**, paste the message (or use **Read current thread** in the extension), and add any points you want included. The generated subject and reply are editable before you copy or insert them.

## 3. Build & load the Chrome extension

```bash
cd frontend
npm run build:ext                   # → dist-extension/
```

Chrome → `chrome://extensions` → enable **Developer mode** → **Load unpacked** → pick `frontend/dist-extension`.

* Click the toolbar icon for the popup (Compose | Refine | History tabs).
* Open Gmail or Outlook Web and start a compose window: a **Mailcraft** button appears inside it. It opens the side drawer; **Insert into email** fills subject and body.
* **Read current thread** pulls the visible message (or your text selection) into the context box.

## How the API key is handled

The key lives **only** in `backend/.env` and is read by the Java backend. The browser never asks for, stores or sends it, and it does not appear in the frontend bundles. The model is also set there (`GEMINI_MODEL`).

| Mode | What it does |
|---|---|
| AI (backend) – default | Browser → Spring Boot → Gemini. Needs `GEMINI_API_KEY` in `backend/.env` |
| Demo | Template text without AI, for trying the interface only |

The header badge shows **AI ready**, **No API key** or **Backend offline** so you can see what is wrong at a glance.

## Notes

* Gmail and Outlook change their DOM often. All selectors live in `frontend/src/extension/domAdapters.ts`.
* Insert places the draft at the start of the compose body, so quoted replies and signatures are kept.

## Features

**Website:** AI email generator · voice-to-email (Chrome/Edge) · reply mode with summarizer and one-click smart replies · document-to-email (PDF, image, text) · personal writing profile (header → person icon) · history and templates.

**Chrome extension:** quick generator popup · Gmail/Outlook inline button · **Instant reply** (reads the open email and writes the reply) · select text → rewrite toolbar (Gmail/Outlook) · voice input · quick templates and tone switcher.

Voice input uses the browser's speech recognition, which sends audio to Google's speech service. In the extension, the first use needs a one-time microphone permission: the mic button offers "Open a tab to allow the microphone".

Not built yet: Gmail integration (sign-in, inbox list, save drafts).
