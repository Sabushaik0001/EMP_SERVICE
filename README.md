# Parabola9 Employment Portal

A full-stack Employee Management & Leave Tracking system tailored to **Parabola 9 India Pvt Ltd** internal HR policies.

- **Backend** — FastAPI · SQLAlchemy · JWT · SQLite (Postgres-ready)
- **Frontend** — React (Create React App) · Tailwind CSS · ShadCN-style components · Radix primitives · Neon dark/light themes
- **Roles** — Employee · Team Lead · Admin (RBAC enforced both API-side and route-side)

---

## ✨ Highlights

- 🎨 Modern, responsive, neon-glow UI with dark **and** light modes
- 🔐 JWT auth, bcrypt-hashed passwords, role-based API authorization
- 🧾 Leave engine modeled on the **official Parabola9 leave policy** (CL/SL/EL/C-Off/Combo Off)
- 📍 Geolocation-aware check-in / check-out with optional geofence
- 🏗️ POD-based team structure, lead/manager hierarchy
- 📊 Dashboard with leave-balance visualizations & org stats
- 🌱 Auto-seeded demo data on first boot

---

## 🧮 Leave Policy implemented

| Type | Annual | Rules |
|---|---|---|
| Casual (CL) | 12 | normal application |
| Sick (SL) | 12 | **>3 consecutive days requires Medical Fitness Certificate URL** |
| Earned (EL) | 15 | **min block of 3 consecutive days; no single/intermittent days** |
| Comp-Off (C-Off) | credited | granted by admin/HR; **valid 30 days**; can combine with CL |
| Combo Off | credited | granted for >7h on holiday/weekly off; **must be availed before next weekly off** (~7 days); cannot be combined with other leaves |

Working hours: **09:00 – 18:00 IST**. Late check-in (>15 min after 09:00) is auto-flagged.

---

## 🚀 Run locally

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # (Windows)  | source .venv/bin/activate on macOS/Linux
pip install -r requirements.txt
copy .env.example .env             # cp on macOS/Linux
uvicorn app.main:app --reload --port 8000
```

API: `http://localhost:8000`  ·  Swagger UI: `http://localhost:8000/docs`

The first launch auto-creates tables and seeds demo data.

#### Switch to PostgreSQL

In `backend/.env`:

```
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/parabola9
```

### 2. Frontend (React)

```bash
cd frontend
npm install
npm start
```

App: `http://localhost:3000` (CRA dev server, proxies `/api` → `:8000`).

---

## 👤 Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@parabola9.com` | `admin123` |
| Team Lead (Alpha) | `lead.alpha@parabola9.com` | `lead123` |
| Team Lead (Beta) | `lead.beta@parabola9.com` | `lead123` |
| Employee | `eve@parabola9.com` | `emp123` |
| Employee | `ravi@parabola9.com` | `emp123` |
| Employee | `mia@parabola9.com` | `emp123` |
| Employee | `noah@parabola9.com` | `emp123` |

---

## 🔌 Key API endpoints

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` → JWT |
| GET  | `/api/auth/me` | current user |
| GET  | `/api/employees` | scoped by role |
| POST | `/api/employees` | admin only |
| PUT  | `/api/employees/{id}` | admin only |
| DELETE | `/api/employees/{id}` | admin only |
| GET  | `/api/pods` / POST `/api/pods` | list / create POD |
| POST | `/api/leaves/apply` | apply leave (validates per policy) |
| GET  | `/api/leaves` | scoped list |
| GET  | `/api/leaves/balance` | per-bucket leave balance |
| PUT  | `/api/leaves/{id}/decision` | team_lead/admin approves/rejects |
| POST | `/api/leaves/comp-off/grant` | admin grants C-Off / Combo Off |
| POST | `/api/attendance/checkin` | `{ latitude, longitude }` |
| POST | `/api/attendance/checkout` | `{ latitude, longitude }` |
| GET  | `/api/attendance/today` | today's record |
| GET  | `/api/attendance/me` | last 60 days |
| GET  | `/api/dashboard/stats` | org stats |

---

## 📁 Project structure

```
EMP_MAN/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry, CORS, startup, dashboard
│   │   ├── config.py            # env settings
│   │   ├── database.py          # SQLAlchemy session
│   │   ├── models.py            # Employee/Pod/Leave/CompOffCredit/Attendance
│   │   ├── schemas.py           # Pydantic v2 schemas
│   │   ├── security.py          # JWT, bcrypt, RBAC dependency
│   │   ├── seed.py              # demo data
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── employees.py
│   │       ├── leaves.py
│   │       └── attendance.py
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── public/index.html
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── package.json
    └── src/
        ├── index.js / App.jsx
        ├── theme.js              # dark/light context
        ├── auth.jsx              # auth context
        ├── api.js                # axios + JWT interceptor
        ├── lib/utils.js
        ├── components/
        │   ├── Layout.jsx · Sidebar.jsx · ThemeToggle.jsx · ProtectedRoute.jsx
        │   └── ui/               # button, card, input, label, badge, table, select, textarea, dialog
        └── pages/
            ├── Login.jsx
            ├── Dashboard.jsx
            ├── Leaves.jsx
            ├── Attendance.jsx
            ├── Team.jsx
            └── Admin.jsx
```

---

## 🛡️ Security notes (production checklist)

- Rotate `JWT_SECRET` and store in a secret manager
- Replace `allow_origins=["*"]` with the deployed frontend URL
- Use Postgres + connection pooling
- Force HTTPS, enable HSTS at the proxy
- Add rate limiting on `/api/auth/login`
- Add audit logging for admin actions

---

Made for Parabola 9 India Private Limited.
