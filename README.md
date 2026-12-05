# ✉️ Mailcraft — AI Email Generator

**Write better emails. Reply faster. Communicate smarter.**

Mailcraft is an AI-powered email assistant that helps users generate, refine, and manage email replies with ease. Built with a single React codebase, it works across three surfaces: a responsive web application, a Chrome extension popup, and an inline Gmail / Outlook drawer.

Powered by Google's Gemini API through a Spring Boot backend, Mailcraft keeps API credentials server-side instead of exposing them in the browser.

---

## ✨ Features

- **AI Email Generation:** Generate context-aware email replies using Gemini.
- **Three Interfaces, One Codebase:** Responsive web app, Chrome extension popup, and Gmail / Outlook inline drawer.
- **Compose:** Create professional email drafts from instructions and context.
- **Reply to Email:** Paste an incoming message and generate an appropriate response.
- **Refine:** Improve existing drafts with AI assistance.
- **Thread Reading:** Extract visible email content or selected text from Gmail and Outlook.
- **One-Click Insertion:** Insert generated subject and body directly into an email compose window.
- **Editable Drafts:** Review and modify generated content before copying or inserting.
- **History:** Access previously generated drafts.
- **Demo Mode:** Explore the interface without configuring an AI API key.
- **Backend Status:** Instantly identify whether AI is ready, the API key is missing, or the backend is offline.

---

## 🖥️ Application Interfaces

| Interface | Description |
|---|---|
| Web Application | Responsive interface for generating and refining emails |
| Chrome Extension Popup | Compact 420 × 600 interface with Compose, Refine, and History tabs |
| Gmail / Outlook Drawer | Inline assistant accessible directly inside supported email compose windows |

---

## 🛠️ Tech Stack

### Frontend
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion

### Backend
- Java 17
- Spring Boot 3
- Maven
- Server-Sent Events (SSE)

### AI Integration
- Google Gemini API

### Browser Integration
- Chrome Extension
- Gmail Web
- Outlook Web

---

## 🏗️ Architecture

```text
                 MAILCRAFT
                     |
          React + TypeScript Frontend
                     |
        +------------+------------+
        |            |            |
      Web App    Chrome Popup   Inline Drawer
        |            |            |
        +------------+------------+
                     |
               Spring Boot API
                  (Java 17)
                     |
             Server-Sent Events
                     |
                Gemini API
```

The frontend communicates with the Spring Boot backend, which securely handles Gemini API requests and streams responses back to the client.

---

## 📁 Project Structure

```text
mailcraft/
│
├── backend/
│   ├── src/
│   ├── .env.example
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   └── extension/
│   │       └── domAdapters.ts
│   ├── package.json
│   └── vite.config.ts
│
├── start.sh
├── start.bat
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- Java 17 or later
- Maven
- Node.js and npm
- Google Gemini API key
- Google Chrome (for extension usage)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/mailcraft.git

cd mailcraft
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a `.env` file using `.env.example` as a template:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
```

Make sure `.env` is included in `.gitignore`.

Start the backend:

```bash
mvn spring-boot:run
```

The backend should now be available at:

`http://localhost:8080`

### 3. Run the Web Application

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Open:

`http://localhost:5173`

### 4. Build the Chrome Extension

Inside the frontend directory:

```bash
npm run build:ext
```

This generates the extension build in:

```text
frontend/dist-extension/
```

### 5. Load the Extension in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the `frontend/dist-extension/` folder.
5. Pin Mailcraft to your Chrome toolbar.

You're ready to use Mailcraft!

---

## 📧 How to Use

### Web Application
1. Open Mailcraft in your browser.
2. Select **Compose**, **Reply**, or **Refine**.
3. Enter your instructions and email context.
4. Generate your email.
5. Edit, copy, or use the generated response.

### Chrome Extension
1. Click the Mailcraft toolbar icon.
2. Choose Compose, Refine, or History.
3. Generate and edit your email.

### Gmail / Outlook Integration
1. Open Gmail or Outlook Web.
2. Start a new compose window or reply.
3. Click the Mailcraft button.
4. Use the inline drawer to generate your response.
5. Click **Insert into email** to fill the subject and body.

You can also use **Read current thread** to extract visible email content or selected text.

---

## 🔐 Security & API Key Management

Mailcraft uses a backend-proxy architecture to keep API credentials away from the browser.

- Gemini API keys are stored in `backend/.env`.
- The Spring Boot backend handles requests to Gemini.
- The frontend does not directly communicate with Gemini using a private API key.
- API credentials should never be committed to GitHub.
- Demo mode allows users to explore the interface without an API key.

**Important:** Keep your `.env` file private and use environment variables for production deployments.

---

## ⚙️ Operating Modes

| Mode | Description |
|---|---|
| AI (Backend) | Generates real AI responses through Spring Boot and Gemini |
| Demo | Uses template-based responses without AI integration |

The application displays backend status through a header badge:

- 🟢 **AI ready**
- 🟡 **No API key**
- 🔴 **Backend offline**

---

## 📝 Development Notes

- Gmail and Outlook frequently update their DOM structures.
- Email DOM selectors are centralized in `frontend/src/extension/domAdapters.ts`.
- Insert operations place the generated draft at the beginning of the compose body to preserve existing quoted replies and signatures.
- The extension build is generated separately from the regular web application build.

---

## 🗺️ Future Improvements

Potential areas for further development:

- Support for additional email platforms.
- More advanced tone and writing-style customization.
- Improved email thread understanding.
- Additional productivity and automation features.
- Enhanced draft management and personalization.

---

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome!

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Open a Pull Request.

---

## 📄 License

This project is currently unlicensed unless a license file is added to the repository. All rights are reserved by default.

---

## 👨‍💻 Author

**Parthojoty Roy Chowdhury**

Computer Science Undergraduate | Full-Stack Developer

Building practical web applications, AI-powered tools, and developer-focused products.

---

**If you find Mailcraft interesting, consider giving the repository a ⭐ on GitHub!**
