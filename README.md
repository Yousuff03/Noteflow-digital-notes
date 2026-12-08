# NoteFlow – Digital Notes App

A clean, minimal, and modern digital note-taking application inspired by Apple Notes. NoteFlow provides a simple writing environment to create, organize, manage, and export notes, with an integrated AI assistant to make note-taking more productive.

## ✨ Overview

NoteFlow is a personal productivity application designed to make managing everyday notes simple and efficient.

It features a minimal three-column interface, rich-text editing, note organization, automatic saving, and AI-powered assistance — all within a clean, distraction-free environment.

## 🚀 Features

### 📝 Note Management
- Create, edit, and delete notes.
- Automatically save notes.
- Pin important notes.
- Archive and restore notes.
- Organize notes into categories.
- View recently updated notes.

### 🔍 Search & Organization
- Search notes by title and content.
- Organize notes using categories.
- Filter pinned and archived notes.
- Access recently deleted notes.

### 🤖 AI Notes Assistant
- Generate summaries of long notes.
- Extract important key points.
- Convert paragraphs into bullet points.
- Generate suitable note titles.
- Explain difficult concepts in simple English.
- Generate questions and answers from notes.

### 📄 Export Notes
- Export individual notes as PDF.
- Download notes as TXT.
- Preserve note titles and content.

### 🎨 User Interface
- Apple Notes-inspired design.
- Minimal and distraction-free interface.
- Three-column layout.
- Light Mode and Dark Mode.
- Responsive design for different screen sizes.
- Clean typography and simple navigation.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type-safe development |
| Vite | Development and build tooling |
| CSS | Styling and responsive design |
| Local Storage | Local note persistence |
| Gemini API | AI-powered note assistance |

## 📂 Project Structure

```text
NOTEFLOW-APP/
│
├── public/
├── src/
│   ├── components/
│   ├── data/
│   ├── lib/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Yousuff03/noteflow-digital-notes.git
```

### 2. Navigate to the Project

```bash
cd noteflow-digital-notes
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and configure the required variables using `.env.example` as a reference.

Add your own Gemini API credentials if required for the AI assistant.

**Important:** Never expose API keys or upload your `.env` file to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal to access NoteFlow.

## 🔮 Future Improvements

- Cloud synchronization.
- User authentication.
- Cross-device note access.
- Advanced note organization.
- Additional AI-powered productivity tools.
- Improved offline support.

## 🎯 Project Goals

The goal of NoteFlow is to build a practical productivity application while exploring modern frontend development, TypeScript, application architecture, local data persistence, API integration, and Generative AI.

## 👨‍💻 Author

**Mohammed Yousuf**

- GitHub: [@Yousuff03](https://github.com/Yousuff03)
- LinkedIn: [Mohammed Yousuf](https://www.linkedin.com/in/mohammed-yousuf-908046297/)

---

⭐ If you find this project interesting, consider giving the repository a star!

**NoteFlow – Your notes, your ideas, your space.**