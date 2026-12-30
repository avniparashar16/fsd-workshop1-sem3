# ReUseBridge — Community Resource Reuse & Sharing Platform

ReUseBridge is a full-stack MERN web application built as an FSD Mini Project (ABES Engineering College, CSE-DS). It helps students and neighbors list unused but usable items (textbooks, calculators, electronics, hostel essentials, furniture, etc.), search and request them, coordinate local handover, and track real reuse activity.

---

## Core Workflow & 6-Stage Lifecycle

Every item moves through a structured lifecycle tracked in MongoDB:

`Available` → `Requested` → `Approved` → `Handed Over` → `Received` → `Reused`

- **Single-approval rule:** Only **one** request can be approved per item (enforced both atomically via `findOneAndUpdate` and via a MongoDB unique partial index on `Request`). Other pending requests are declined automatically.
- **No duplicate/self requests:** Users cannot request their own listings or create duplicate active requests for the same item.
- **Restoring availability:** Rejecting or cancelling a request returns the item to `Available` when no other pending request remains.
- **Accurate reuse counting:** When the approved receiver confirms receipt, `receivedAt` and `reusedAt` are recorded and the item becomes `Reused`. Only confirmed `Reused` items count in reuse statistics.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router, Chart.js (`react-chartjs-2`), plain CSS, `fetch()`
- **Backend:** Node.js, Express 5, Mongoose 9, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Database:** MongoDB / MongoDB Atlas

---

## Folder Structure

```text
ReUseBridge/
├── backend/
│   ├── middleware/authMiddleware.js   # JWT verification & admin role check
│   ├── models/                        # User, Item, Request, Notification, Report
│   ├── routes/                        # auth, item, request, notification, admin
│   ├── utils/notifications.js         # Helper for DB-backed in-app alerts
│   ├── seed.js                        # Safe env-based admin + optional demo data
│   ├── server.js                      # Express app & MongoDB connection
│   ├── .env                           # Local config (never committed)
│   └── .env.example                   # Template of required env variables
└── frontend/
    ├── src/
    │   ├── api.js                     # Simple fetch() helper with JWT header
    │   ├── context/AuthContext.jsx    # Login state & unread alert counter
    │   ├── utils/constants.js         # Categories, dates, SVG fallback images
    │   ├── components/                # Navbar, Footer, ItemCard, StatusTracker, CategoryChart
    │   └── pages/                     # Home, Items, ItemDetail, AddItem, Login, Register,
    │                                  # Dashboard, MyRequests, MyListings, Notifications, Profile, Admin
    ├── .env.example
    └── index.html
```

---

## Setup Instructions

### 1. Backend

```bash
cd backend
npm install
```

Configure `backend/.env` (copy from `backend/.env.example` if setting up fresh):

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_secret
ADMIN_NAME=ReUseBridge Admin
ADMIN_EMAIL=admin@reusebridge.local
ADMIN_PASSWORD=your_strong_admin_password
```

> **MongoDB Atlas tip:** If you see `MongooseServerSelectionError`, open **MongoDB Atlas → Network Access** and add your current IP address (and make sure your cluster is not paused).

Start the backend server:

```bash
npm run dev
```

It runs on `http://localhost:5000`.

### 2. Optional Admin & Demo Seeding

Normal registration **always** creates a `"user"` account. To create the initial admin account (using credentials from `backend/.env`):

```bash
cd backend
node seed.js
```

To also add 2 demo student accounts and 8 sample campus listings (only runs if the items collection is empty):

```bash
node seed.js --demo
```

Demo student accounts created by `--demo` (default password `Student@123`, override via `DEMO_USER_PASSWORD` in `.env`):
- `aarav.demo@reusebridge.local`
- `priya.demo@reusebridge.local`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`).
If your backend uses a different URL, create `frontend/.env` with `VITE_API_URL=http://localhost:5000/api`.

To verify lint and production build:

```bash
npm run lint
npm run build
```

---

## REST API Endpoints

| Area | Method & Path | Access | Description |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/register` | Public | Register a new regular (`user`) account |
| Auth | `POST /api/auth/login` | Public | Authenticate user and return JWT |
| Auth | `GET /api/auth/me` | Auth | Get profile and personal activity counts |
| Auth | `PUT /api/auth/me` | Auth | Update name and locality |
| Items | `GET /api/items` | Public | Browse/filter (`search`, `category`, `condition`, `availableOnly`, `owner`) |
| Items | `GET /api/items/stats` | Public | Community stats, Chart.js category aggregation & recent activity |
| Items | `GET /api/items/my-stats` | Auth | Personal counts for the dashboard |
| Items | `GET /api/items/:id` | Public | Item details (adds user's request info when logged in) |
| Items | `POST /api/items` | Auth | Create a new item listing |
| Items | `PUT /api/items/:id` | Owner | Edit listing details |
| Items | `DELETE /api/items/:id` | Owner / Admin | Delete a listing |
| Requests | `POST /api/requests` | Auth | Request an available item |
| Requests | `GET /api/requests` | Auth | List incoming & sent requests (`?type=sent\|received`) |
| Requests | `PATCH /api/requests/:id/respond` | Owner | Approve or reject (`{ action: "approve" \| "reject" }`) |
| Requests | `PATCH /api/requests/:id/cancel` | Requester | Cancel a pending request |
| Requests | `PATCH /api/requests/:id/handover` | Owner | Mark approved item as `Handed Over` |
| Requests | `PATCH /api/requests/:id/receive` | Requester | Confirm receipt (`receivedAt` saved, status set to `Reused`) |
| Alerts | `GET /api/notifications` | Auth | Get in-app notifications and unread count |
| Alerts | `PATCH /api/notifications/:id/read` | Auth | Mark one notification as read |
| Alerts | `PATCH /api/notifications/read-all` | Auth | Mark all notifications as read |
| Admin | `POST /api/reports` | Auth | Report an inappropriate listing |
| Admin | `GET /api/admin/overview` | Admin | Platform counts, reports, all listings, and users |
| Admin | `PATCH /api/admin/reports/:id` | Admin | Dismiss or resolve a report |
| Admin | `DELETE /api/admin/items/:id` | Admin | Remove a listing and resolve open reports |

---

## Architecture Summary (Quick Explanation for Review)

1. **Frontend (React + Vite):** Handles pages, forms, filters, the 6-stage `StatusTracker`, and the `Chart.js` bar chart. It calls backend APIs using a single `fetch()` helper (`src/api.js`) that attaches the JWT Bearer token.
2. **Backend (Node.js + Express):** Validates input, verifies JWT tokens and ownership/role permissions (`authMiddleware.js`), runs request/handover state rules atomically, and returns clean JSON responses.
3. **Database (MongoDB + Mongoose):** Stores `Users`, `Items`, `Requests`, `Notifications`, and `Reports`. Partial unique indexes protect against duplicate active requests and multiple approvals per item.

---

## Explicitly Out of Scope (Planned / Excluded)

Per the project scope: online payments, shipping/delivery, GPS/maps, real-time chat, email/OTP verification, Cloudinary image uploads, AI recommendations, and borrow-and-return workflows.
