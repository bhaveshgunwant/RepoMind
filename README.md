# RepoMind

**AI-Powered Repository Intelligence, Interactive Codebase Q&A, Documentation Generation, and Context Management System**

RepoMind analyzes any GitHub repository and branch using the GitHub REST API and Google Gemini, giving developers an interactive codebase Q&A assistant, instant `README.md` generation, and a persistent `context.md` file to carry project knowledge across AI-assisted development sessions.

## Key Features

- **GitHub Repository & Branch Analysis**: Inspects repository metadata, directory tree, tech stack, dependencies, and key source files.
- **Interactive Codebase Q&A**: Ask natural-language questions grounded in the analyzed repository with exact file citations and persisted chat history.
- **Automated `README.md` Generator**: Produces structured project documentation with live Markdown preview, inline editing, copy, and `.md` download.
- **Persistent `context.md` Manager**: Combines codebase architecture with developer-provided progress notes (completed work, pending tasks, technical decisions) for seamless AI session handoffs.
- **Resilient Persistence**: Uses MongoDB (Mongoose) when `MONGODB_URI` is configured and automatically falls back to a local JSON store for zero-config local development.

## Architecture & Directory Structure

```text
RepoMind/
├── package.json              # Root scripts (dev, build, start)
├── render.yaml               # Render Blueprint for backend deployment
├── backend/                  # Node.js + Express.js REST API
│   ├── .env.example
│   └── src/
│       ├── config/           # Environment & MongoDB connection (with JSON fallback)
│       ├── controllers/      # Route handlers (repos, chat, docs)
│       ├── middlewares/      # Validation & centralized error handling
│       ├── models/           # Mongoose schemas (RepositoryAnalysis, ChatSession)
│       ├── routes/           # Express API routes (/api/repos, /api/chat, /api/docs)
│       ├── services/         # GitHub REST API, Codebase Analyzer, Gemini AI, Store
│       └── utils/            # ApiError & GitHub URL parser
└── frontend/                 # React + Vite SPA
    ├── vercel.json           # Vercel SPA routing config
    ├── .env.example
    └── src/
        ├── api/              # Backend API client
        ├── components/       # Header, RepoInputBar, RepoOverview, QAChatPanel, DocsPanel, HistorySidebar
        └── utils/            # Markdown download helper
```

## Local Development

1. Install dependencies in root, backend, and frontend:
   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```
2. Create `backend/.env` from `backend/.env.example` and add your `GEMINI_API_KEY`:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Start both backend (`http://localhost:5001`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev
   ```

## Deployment

### Backend on Render
1. Create a new **Web Service** on [Render](https://render.com) connected to this GitHub repository (or use `render.yaml` Blueprint).
2. Set **Root Directory** to `backend`, **Build Command** to `npm install`, **Start Command** to `npm start`, and **Health Check Path** to `/api/health`.
3. Add environment variables:
   - `GEMINI_API_KEY` — your Google Gemini API key
   - `GEMINI_MODEL` — `gemini-3.8-flash`
   - `FRONTEND_URL` — your Vercel production URL (e.g. `https://repomind.vercel.app`, or comma-separated origins)
   - `MONGODB_URI` — MongoDB Atlas connection string (recommended for persistent cloud storage)
   - `GITHUB_TOKEN` — *(optional)* GitHub PAT to increase API rate limits

### Frontend on Vercel
1. Import this repository in [Vercel](https://vercel.com) and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
3. Add environment variable:
   - `VITE_API_BASE_URL` — your Render backend URL (e.g. `https://repomind-api.onrender.com/api`)
4. Deploy. `frontend/vercel.json` handles SPA client-side routing automatically.
