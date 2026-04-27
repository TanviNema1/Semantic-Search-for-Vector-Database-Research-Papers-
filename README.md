# 🔬 Semantic Lab — Research Intelligence Engine

A full-stack semantic search engine for academic research papers, powered by **arXiv data**, **Supabase PostgreSQL**, and a **vector similarity search** engine with synonym expansion.

![Semantic Lab Dashboard](https://img.shields.io/badge/Status-Live-009688?style=for-the-badge)
![Papers](https://img.shields.io/badge/Papers-293+-3F51B5?style=for-the-badge)
![Backend](https://img.shields.io/badge/Backend-Supabase-00BCD4?style=for-the-badge)

---

## ✨ Features

- 🔐 **Login system** with demo credentials
- 🔍 **Semantic search** with synonym expansion (`ml` → finds `machine learning`, `deep learning`, `neural network`)
- 📊 **Similarity scores** on all search results
- 📈 **Executive dashboard** with live stats from Supabase
- 📂 **Datasets tab** — 6 clickable dataset categories
- ⚙️ **Pipelines tab** — 5 animated pipelines with live Run/Pause controls
- 🔔 **Notifications panel** with clickable alerts
- ⚙️ **Settings panel** with dark mode, compact view, toggles
- 👤 **Profile modal** with live saved paper count
- 📄 **Paper detail view** with citations, versions, related papers
- 🌙 **Dark mode** toggle
- 293+ real arXiv papers across ML, NLP, CV, Robotics, Quantum, Bio

---

## 🚀 Demo Credentials

| Field | Value |
|-------|-------|
| Email | `athorne@semai.org` |
| Password | `demo1234` |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla HTML + CSS + JavaScript |
| Database | Supabase (PostgreSQL) |
| Search | Custom semantic engine with synonym expansion |
| Data | arXiv API (real research papers) |
| Hosting | `npx serve` / Netlify / Vercel |

---

## ⚡ Local Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/semantic-lab.git
cd semantic-lab

# 2. Set up backend env
cd backend
cp .env.example .env
# Edit .env with your Supabase credentials

# 3. Install backend deps
npm install

# 4. Seed the database (optional - uses arXiv API, no Kaggle needed)
node ingest-arxiv-api.js

# 5. Serve the frontend
cd ..
npx serve . --listen 5500

# 6. Open http://localhost:5500
```

---

## 🔑 Environment Variables

Create `backend/.env` with:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
DATABASE_URL=postgresql://postgres:PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres
```

---

## 📁 Project Structure

```
semantic-lab/
├── index.html          # Main SPA (all pages)
├── app.js              # UI logic, routing, charts
├── db.js               # Supabase client + all DB queries
├── style.css           # All styles
├── backend/
│   ├── seed.js         # Seed demo papers
│   ├── ingest-arxiv-api.js  # Fetch real arXiv papers
│   ├── ingest-kaggle.js     # Kaggle dataset ingestion
│   ├── enable-rls.js        # Supabase RLS setup
│   └── .env.example         # Environment template
└── dbms                # Database schema (SQL)
```

---

## 🗄 Database Schema

See [`dbms`](./dbms) for the full PostgreSQL schema including:
- `papers`, `authors`, `categories`, `venue`
- `paper_authors`, `paper_categories`, `citations`
- `embedding_models`, `embeddings_drift`
- `search_history`, `query_performance`, `search_feedback`
- `user_saved_papers`, `app_users`

---

## 📜 License

MIT — feel free to use for academic projects!
