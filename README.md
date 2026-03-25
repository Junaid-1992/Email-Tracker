# 📬 Upwork Email Tracker

A production-ready fullstack system to automatically fetch, store, and manage Upwork emails across multiple IMAP accounts. Built with **Node.js + Express + MongoDB** (backend) and **React + Vite + TanStack Query** (frontend).

---

## ✨ Features

- 🔄 **Auto-sync** Upwork emails every 5 minutes via cron
- 📧 **Multi-account** IMAP support (Gmail, Outlook, Yahoo, custom)
- 🔍 **Smart filtering** — only captures `*@email.upwork.com` and `donotreply@upwork.com`
- 🏷️ **Auto-categorization** — jobs, interviews, payments, messages
- 🔐 **Secure** — AES-256 encrypted IMAP passwords, JWT auth, bcrypt, rate limiting
- 📎 **Attachment support** up to 10MB
- 🏷️ **Tagging system** with manual email creation
- 📤 **Email forwarding/sending** via SMTP
- 🔒 **DOMPurify** sanitized HTML email rendering
- 📱 **Responsive** dark-mode UI

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- MongoDB 7+ (local or Atlas)
- Git

### 1. Clone & configure

```bash
git clone <repo-url>
cd upwork-tracker

# Backend env
cp backend/.env.example backend/.env
# Edit backend/.env — fill in JWT_SECRET, ENCRYPTION_KEY, etc.
```

### 2. Start backend

```bash
cd backend
npm install
npm run dev
# Runs on http://localhost:5000
```

### 3. Start frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

### 4. Open the app

Visit `http://localhost:5173`, register an account, then add your IMAP account.

---

## 🐳 Docker Compose (Production)

```bash
# 1. Create root .env
cp .env.example .env
# Edit .env — set JWT_SECRET, JWT_REFRESH_SECRET, ENCRYPTION_KEY

# 2. Build & run
docker-compose up --build -d

# App runs at http://localhost
# API at http://localhost:5000
```

## 📧 Gmail Setup (App Passwords)

Gmail requires an **App Password** instead of your regular password:

1. Enable 2-Factor Authentication on your Google account
2. Go to [Google Account Security](https://myaccount.google.com/security)
3. Under "2-Step Verification" → **App passwords**
4. Generate a password for "Mail" on "Other device"
5. Use this 16-character password when adding your Gmail account

**IMAP Settings for Gmail:**
- Host: `imap.gmail.com`
- Port: `993`
- TLS: `true`

---

## 📮 API Reference

Import `postman_collection.json` into Postman for a complete, runnable API collection.


## 🏗️ Project Structure

```
upwork-tracker/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/       # Auth + validation
│   │   ├── models/           # Mongoose schemas
│   │   ├── routes/           # Express routers
│   │   ├── services/         # IMAP, mailer, encryption
│   │   ├── cron/             # 5-min sync cron
│   │   ├── utils/            # JWT + validators
│   │   └── app.js            # Entry point
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Auth, Dashboard, EmailList, EmailViewer
│   │   ├── hooks/            # useAuth, useEmails (TanStack Query)
│   │   ├── pages/            # DashboardPage
│   │   ├── services/         # Axios API client
│   │   ├── App.jsx           # Router + protected routes
│   │   └── main.jsx          # React entry
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
├── postman_collection.json
└── README.md
```

---

## 🔐 Security Details
---

## 🔄 Upwork Email Filter

Only emails from these senders are stored:

```
*@email.upwork.com
donotreply@upwork.com
```

**Auto-categorization by subject keywords:**

| Keywords | Type |
|---|---|
| `interview` | `interview` |
| `offer`, `hired`, `contract`, `payment`, `paid`, `invoice` | `payment` |
| `proposal`, `job`, `invitation` | `job` |
| everything else | `message` |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Backend | Express 4 |
| Database | MongoDB 7 + Mongoose |
| Auth | JWT + bcrypt |
| Email (IMAP) | imap-simple + mailparser |
| Email (SMTP) | nodemailer |
| Scheduler | node-cron |
| Validation | Zod |
| Frontend | React 18 + Vite |
| State/Data | TanStack Query v5 |
| Styling | Tailwind CSS |
| HTTP Client | Axios |
| HTML Sanitizer | DOMPurify |
| Notifications | react-hot-toast |
| Containerization | Docker + docker-compose |

---

## 📄 License

MIT
