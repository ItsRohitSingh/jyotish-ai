# JyotishAI UI

Angular 22 standalone frontend for the JyotishAI Vedic astrology companion.

## Setup

Use Node.js 22.22.3 or newer (Angular 22's supported range).

```powershell
cd .\jyotish-ai
npm install
Copy-Item .env.example .env
npm start
```

The browser app expects the Worker at `http://localhost:8787`. Override it at runtime with:

```javascript
localStorage.setItem('jyotish-api-url', 'https://your-worker.example');
```

## Production build

```powershell
npm run build
```

The build output is written to `dist\jyotish-ai`.

## Structure

- `src/app/app.component.ts` — onboarding, consultation modes, and workspace shell
- `src/app/components/` — SVG Kundli, Dasha timeline, SSE chat, and Milan views
- `src/app/services/` — API, reactive city search, and localStorage chart store
- `src/app/types.ts` — shared frontend contracts
- `tailwind.config.js` / `postcss.config.js` — Tailwind styling
