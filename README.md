# AI Trading Intelligence

Full PWA build source is packaged in the ordered base64 parts under `payload/`. GitHub Actions assembles and deploys the site to GitHub Pages on pushes to `main`.

## Features
- Six rule-based strategy engines: CAN SLIM growth, Weinstein stage, Minervini SEPA/VCP proxy, Livermore 20-day pivot, Turtle 55-day breakout, foreign/institution/pension flow.
- KOSPI/KOSDAQ all-stock scanning from uploaded historical price CSV.
- Investor net buying totals over 5/10/20 trading sessions.
- Quarterly revenue, operating profit and EPS growth inputs.
- Watchlist, local alert history, optional browser notifications, CSV exports and position sizing.
- PWA install and app-shell offline cache.

## Deployment
GitHub Actions workflow: `.github/workflows/deploy.yml`. Check repository Settings → Pages → Source: GitHub Actions.

## Data and limits
Static GitHub Pages cannot safely store API secrets or run scheduled background monitoring. Price, investor-flow and financial CSV data are user supplied. An optional third-party daily quote snapshot is shown separately and is not an official KRX API or real-time feed. For verified automatic KRX/OpenDART ingestion, use a backend proxy with secrets stored server-side. Browser alerts are generated when the user runs a scan; continuous background alerts require a backend and scheduler. No automated trading is provided. VCP is an approximation and all scoring rules require backtesting before investment use.
