<div align="center">

# narrativa-app

**Writing interface for the Narrativa platform.**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![TipTap](https://img.shields.io/badge/TipTap-v3-1A1A2E?style=flat-square)](https://tiptap.dev)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](../LICENSE)

</div>

---

## About

`narrativa-app` is the frontend for Narrativa — a writing environment designed for long-form fiction. It provides a rich text editor backed by a REST API, a full entity management panel (characters, locations, notes), and an AI narrative analysis engine that runs entirely in the browser.

---

## Requirements

| Tool | Version |
|------|---------|
| Node.js | ≥ 18 |
| npm | ≥ 9 |
| [narrativa-api](https://github.com/your-username/narrativa-api) | running on `localhost:8000` |

---

## Setup

```bash
git clone https://github.com/your-username/narrativa-app.git
cd narrativa-app

npm install
npm run dev
```

Open `http://localhost:5173`.

Make sure `narrativa-api` is running before opening the app.

---

## Features

### Writing
- **Rich text editor** — TipTap v3, distraction-free, full keyboard control
- **Multi-chapter management** — create, navigate, and organize chapters from the sidebar
- **Autosave** — debounced (1.5s), saves to the API as you type, configurable
- **Import files** — `.txt`, `.md`, `.docx` directly into a chapter
- **Export to Word** — download any project as a `.docx` file

### Story World
- **Characters** — name, role, description — scoped to each story
- **Locations** — name, type, description — scoped to each story
- **Notes** — freeform notes attached to each story

### AI Narrative Engine
Runs entirely in the browser. Requires your own API key (Anthropic or OpenAI).

| Mode | What it does |
|------|-------------|
| **Inconsistency detection** | Finds contradictions, continuity errors, and logic breaks |
| **Character analysis** | Checks if characters act consistently with their established backstory |
| **World coherence** | Flags rules of your fictional world that get violated later |
| **Scene expansion** | Develops a fragment — detail, dialogue, or atmosphere |
| **Style rewriting** | Rewrites a passage in descriptive, minimalist, epic, or other styles |
| **Editorial review** | Six-axis review — arc, rhythm, tone, continuity, characters, coherence |

The AI key is stored in `localStorage` and never sent to `narrativa-api`.

### Reference Tools
- **Dictionary** — inline word definitions
- **Synonyms & Antonyms** — Datamuse API, no account required

### Customization
- Dark / Light theme
- Font size (14–26px)
- Text width — normal (680px) or wide (900px)
- Autosave toggle
- Daily word count goal

---

## Architecture

```
src/
├── App.tsx                     # Single view orchestrator
│                               # vista: 'dashboard' | 'editor' | 'settings'
├── types.ts                    # Shared TypeScript interfaces
├── promptTemplates.ts          # AI prompt library (6 templates)
│
├── services/
│   └── IAService.ts            # Anthropic / OpenAI adapter (auto-detected)
│
├── components/
│   ├── Dashboard.tsx           # Story list, creation
│   ├── TopBar.tsx              # Title, save status, navigation
│   ├── Sidebar.tsx             # Chapters + Characters + Locations + Notes
│   ├── EditorPanel.tsx         # TipTap rich text editor
│   ├── AnalysisPanel.tsx       # 4-tab right panel
│   ├── Dictionary.tsx          # Word definitions
│   ├── Sinonimos.tsx           # Synonyms & antonyms
│   ├── Settings.tsx            # User preferences
│   └── IA/
│       ├── IAPlayground.tsx    # AI testing panel (no editor connection yet)
│       └── IAIntegration.ts    # Helpers for future editor integration
│
└── utils/
    └── exportToWord.ts         # .docx export via docx + file-saver
```

**Key design decisions:**
- No router — views are controlled by a `vista` state in `App.tsx`
- `App.tsx` is the sole orchestrator: all state, all API calls, all handlers
- AI calls go directly from the browser to Anthropic or OpenAI — never through the backend
- CSS custom properties (`--editor-font-size`, `--editor-max-width`) apply user preferences without touching component logic

---

## AI Configuration

1. Open Narrativa → **Settings** (⚙)
2. Go to **Inteligencia Artificial**
3. Paste your API key:
   - Anthropic: `sk-ant-...` → uses `claude-sonnet-4-6`
   - OpenAI: `sk-...` → uses `gpt-4o`
4. Save

The provider is auto-detected from the key prefix. No additional configuration needed.

To use the AI playground: open any story → click the **IA** tab in the right panel.

---

## AI Principles

Every AI prompt in this application enforces four rules:

1. **The AI talks to the story, not the author** — no generic writing advice
2. **The AI remembers the full narrative flow** — analysis is always against the full text
3. **The AI treats every line as part of a coherent universe** — character knowledge and state are tracked
4. **The AI uses only the provided text** — gaps are flagged as gaps, not filled with assumptions

---

## Scripts

```bash
npm run dev      # Start dev server at localhost:5173
npm run build    # Type-check and build for production
npm run preview  # Preview production build locally
```

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@tiptap/react` + `@tiptap/starter-kit` | Rich text editor |
| `mammoth` | Import `.docx` files |
| `docx` + `file-saver` | Export to `.docx` |
| React 19 | UI framework |
| TypeScript 5.9 | Type safety |
| Vite 8 | Build tool |

No AI SDK is used — calls to Anthropic and OpenAI are made via native `fetch`.

---

## Deployment

```bash
npm run build
# Deploy the dist/ folder to any static host (Vercel, Netlify, etc.)
# Set VITE_API_URL env var to point to your production narrativa-api instance
```

> Note: the API URL is currently hardcoded to `http://localhost:8000/api`.
> Before deploying, replace it with an environment variable in `src/App.tsx`.

---

## Related

- [narrativa-api](https://github.com/your-username/narrativa-api) — Backend API
- [narrativa](https://github.com/your-username/narrativa) — Project hub & documentation

---

<div align="center">

Part of the [Narrativa](https://github.com/your-username/narrativa) project.

</div>
