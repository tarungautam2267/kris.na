# Copilot Instructions for AI Coding Agents

## Project Overview
- This monorepo contains a Next.js frontend (`start/`, `frontend/krisna/`) and a Python backend (`backend/`).
- The frontend uses Next.js App Router, Tailwind CSS, Framer Motion, GSAP, and Lottie for UI/animation.
- The backend provides API endpoints and audio processing utilities (see `backend/app.py`, `backend/tts_utils.py`, `backend/whisper_utils.py`).

## Key Workflows
- **Frontend Development:**
  - Start dev server: `npm run dev` (from `start/` or `frontend/krisna/`)
  - Main entry: `src/app/page.tsx` (App Router)
  - Components: `src/components/` and `frontend/krisna/components/`
  - Styling: Tailwind via `globals.css`, custom themes in `public/`
- **Backend Development:**
  - Run API: `python backend/app.py` (ensure dependencies from `transformers-env/`)
  - Audio output: `backend/audio_output/` (organized by session)
  - Python virtual environment: `transformers-env/`

## Patterns & Conventions
- **Component Structure:**
  - Use functional React components, hooks, and context for state management.
  - Animation: Prefer Framer Motion for transitions, GSAP for complex sequences, Lottie for vector animations.
- **API Integration:**
  - Frontend communicates with backend via REST endpoints (see fetch calls in `src/` and `components/`).
  - Audio files are streamed or fetched from `backend/audio_output/`.
- **Session Management:**
  - Audio and session data are stored in per-session folders under `backend/audio_output/`.
- **Font Optimization:**
  - Use `next/font` for custom fonts (see `README.md` for Geist setup).

## External Dependencies
- **Frontend:** Next.js, Tailwind, Framer Motion, GSAP, Lottie
- **Backend:** Python, Transformers, Whisper, TTS libraries

## Examples
- To add a new animated chat component, place it in `frontend/krisna/components/`, use Framer Motion for entrance/exit, and fetch backend responses via REST.
- To process audio, update `backend/tts_utils.py` or `backend/whisper_utils.py` and ensure output is saved in the correct session folder.

## Tips for AI Agents
- Always check both `start/` and `frontend/krisna/` for frontend code.
- For backend changes, ensure compatibility with the Python environment in `transformers-env/`.
- Follow existing patterns for API calls and session data organization.
- Reference `README.md` for build/run commands and font setup.

---
If any section is unclear or missing, please request clarification or provide feedback for improvement.
