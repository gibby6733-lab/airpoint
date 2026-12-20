# AirPoint MVP

A minimal Next.js dew point calculator.

## PostFlow (separate app in `postflow/`)
This repo also contains PostFlow, a private social media manager. It is a standalone Next.js app with its own `package.json`, tests and deployment, and is unrelated to the AirPoint site above. AirPoint's build, tests and deploy are unaffected by it. See [`postflow/README.md`](postflow/README.md). Deploy it as a separate Vercel project with Root Directory set to `postflow`.

## Run (AirPoint)
npm install
npm run dev

## Test
npm test

## Build
npm run build

## Launch checklist
- Buy/choose a domain only after final brand check.
- Deploy to a production host.
- Add sitemap.xml and robots.txt.
- Add Search Console verification.
- Add privacy/terms/contact pages before monetization.
- Keep calculation tests in CI so failed tests block deployment.
- Treat condensation output as an estimate, not a guarantee.
