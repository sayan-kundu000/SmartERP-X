# SmartERP X - Enterprise-Grade Business Operating System

SmartERP X is a complete desktop-first enterprise-grade business operating system. It integrates accounting ledger operations, transaction posting, billing, local RAG AI assistance, predictions, Monte Carlo simulations, workflow configurations, OCR invoice scanners, and compliance engines.

Designed for a **keyboard-first** operating model, the app can be run as a standard Web client or in native **Electron Desktop** mode wrapping the Vite React SPA bundle.

---

## Technical Architecture

```mermaid
graph TD
    A[Electron Desktop / Vite SPA Client] -->|HTTP Proxy REST APIs| B[FastAPI Backend Web Server]
    B -->|Database Session| C[SQLAlchemy DB Pool]
    C -->|Fallback| D[(SQLite Local DB)]
    C -->|Production| E[(PostgreSQL Instance)]
    B -->|Data Science Pipelines| F[Scikit-Learn & XGBoost]
    B -->|Knowledge Graph| G[NetworkX Manager]
    B -->|Semantic Retrieval| H[SentenceTransformers & FAISS]
```

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Zustand, React Query
- **Backend**: Python 3.12, FastAPI, SQLAlchemy, Pydantic, Pandas, NumPy, Scikit-Learn, XGBoost, NetworkX, FAISS, SentenceTransformers
- **Desktop**: Electron Shell client
- **Database**: PostgreSQL (Production) with automatic SQLite local file fallback (`smarterp.db`)

---

## Localhost Setup Instructions

### Prerequisites
- Node.js (v18+)
- Python (3.12+)

### Step 1: Install All Monorepo Dependencies
From the root workspace folder, run:
```bash
npm run install:all
```
This installs core workspace scripts, frontend client libraries, and desktop Electron scripts.

### Step 2: Start the FastAPI Backend
Create a virtual environment, install requirements, and run the backend hot-reload server:
```bash
cd backend
python -m venv venv
.\venv\Scripts\python -m pip install -r requirements.txt
.\venv\Scripts\python -m uvicorn main:app --reload
```
The server will boot on `http://localhost:8000`. The first run will automatically seed default company assets, users, ledgers, items, and vectors.

### Step 3: Run the Frontend & Electron
You can start the React SPA in the browser or launch the desktop application:

- **Web SPA Mode**:
  ```bash
  npm run dev:frontend
  ```
  Open `http://localhost:3000` in your browser.

- **Desktop Mode**:
  Open another terminal in the root workspace and run:
  ```bash
  npm run start:desktop
  ```
  This fires the frameless Electron desktop window.

### Step 4: Access System
Log in with developer credentials:
- **Username:** `admin`
- **Password:** `admin123`

---

## Keyboard Operating System Guide

| Shortcut | Scope | Action Description |
|---|---|---|
| **F1** | Global | Open Keyboard Shortcuts help page |
| **F2 / Ctrl+K** | Global | Open Central Command Search Palette |
| **F3** | Global | Toggle Company context selector modal |
| **F4** | Global | Close current active workspace Tab |
| **Esc** | Global | Clear input focus or close modals |
| **Ctrl + H** | Global | Navigate to Dashboard home |
| **Alt + L** | Masters | Open General Ledgers registry |
| **Alt + S** | Masters | Open Stock Items list |
| **F5 - F9** | Vouchers | Post Sales, Payments, Receipts, Purchases, Journals |
| **Ctrl + I** | Inventory | Open Stock & Warehouse inventory |
| **Ctrl + B** | Billing | Open POS Billing Terminal |
| **Ctrl + Q** | Global | Log out of system / clear sessions |
