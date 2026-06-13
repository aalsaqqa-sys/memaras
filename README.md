# Meamar AI Studio

AI-powered architectural concept planning MVP for Saudi residential projects, focused first on Riyadh villas.

## What is included

- Arabic RTL React/Vite frontend
- Server-side Express API for design and image generation
- OpenAI planning prompt with structured JSON schema
- Deterministic normalization, required-space repair, auto-layout, and validation pipeline
- SVG 2D schematic floor plans from final coordinates
- Three.js / React Three Fiber schematic 3D model
- Server-side AI image generation endpoints
- Local JSON persistence for valid projects and generated image metadata
- Rooms, quantities, cost estimate, compliance, and PDF report tabs

## Environment variables

Create `.env` for server-side secrets only:

```bash
OPENAI_API_KEY=...
OPENAI_PLANNING_MODEL=gpt-4.1
OPENAI_IMAGE_MODEL=gpt-image-1
PORT=8787
```

If `OPENAI_API_KEY` is missing, the app uses a deterministic local planning/image placeholder path for development. No API key is read in the browser.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npm start
```

The Vite frontend proxies `/api` to the backend on port `8787`.
