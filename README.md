# DisasterAid — Setup Guide
### DBMS Mini Project | Group 17 | B.Tech CSE SY Sem IV

---

## Folder Structure After Setup

```
disaster-relief/
├── client/          ← React frontend
├── server/          ← Node.js + Express backend
└── database/
    └── schema.sql   ← Run this first in MySQL Workbench
```

---

## STEP 1 — Run the Database

1. Open **MySQL Workbench**
2. Open `schema.sql`
3. Click the ⚡ Execute button (runs everything)
4. You should see: tables, views, triggers, procedures, sample data ✅

---

## STEP 2 — Configure DB Password

Open `server/db.js` and change this line:
```js
password: 'YOUR_MYSQL_PASSWORD',
```
Replace with your actual MySQL root password.

---

## STEP 3 — Start the Backend

Open a terminal in VS Code:
```bash
cd server
npm install
npm run dev
```
You should see: `Server running on http://localhost:5000` ✅

---

## STEP 4 — Start the Frontend

Open a **second terminal** in VS Code:
```bash
cd client
npm install
npm run dev
```
Open browser at: **http://localhost:3000** ✅

---

## What Each Page Demonstrates (for viva)

| Page         | SQL Concepts Used                                      |
|--------------|--------------------------------------------------------|
| Dashboard    | Aggregate queries, COUNT, SUM, VIEW (LowStockView)     |
| Victims      | SELECT + WHERE + LIKE, INSERT, UPDATE, DELETE, JOIN    |
| Shelters     | LEFT JOIN (unassigned teams), stored procedure         |
| Resources    | LowStockView, UPDATE trigger on distribution           |
| Distribution | INSERT with FK, trigger reduces stock automatically    |
| Reports      | ReliefSummaryView, correlated subquery, cursor proc    |
| Audit Log    | BEFORE DELETE trigger → VictimAuditLog                 |

---

## Triggers to Show in Viva

1. **trg_victim_insert_occupancy** — Add a victim → shelter occupancy auto-increases
2. **trg_victim_delete_occupancy** — Delete victim → occupancy auto-decreases
3. **trg_victim_delete_audit**     — Delete victim → row saved in VictimAuditLog
4. **trg_prevent_overflow**        — Try adding to a full shelter → get error
5. **trg_distribution_reduce_stock** — Log distribution → resource quantity auto-reduces

---

## Stored Procedures to Show

1. `CALL GetVictimsByShelter(1)` — victims in shelter #1
2. `CALL ClassifyShelters()`     — shelters classified by load level
3. `CALL RegisterVictimAutoAssign(...)` — auto-assign to best shelter
4. `CALL UpdateOccupancySummary()` — cursor iterates all shelters

---

## Common Issues

**Port already in use:**
```bash
# Kill process on port 5000
npx kill-port 5000
```

**MySQL connection refused:**
- Make sure MySQL service is running in MySQL Workbench
- Check your password in `server/db.js`

**CORS error in browser:**
- Make sure backend is running on port 5000
- Both servers must be running simultaneously
