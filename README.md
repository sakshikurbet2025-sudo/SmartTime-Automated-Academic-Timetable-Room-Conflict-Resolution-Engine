# SmartTime — Automated Academic Scheduling System

A responsive React + Vite frontend prototype for an academic timetable and scheduling platform.

## 1. Requirements
- Node.js 18 or newer
- npm (included with Node.js)

## 2. Run locally
Open this folder in VS Code, then open the terminal and run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## 3. Demo login credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@smarttime.com | Admin@2026 |
| Faculty | faculty@smarttime.com | Faculty@2026 |
| Student | student@smarttime.com | Student@2026 |

## 4. Included features
- Role-based demo login (Admin, Faculty, Student)
- Role-specific navigation and dashboards
- Weekly and list timetable views
- Add and remove timetable sessions (Admin)
- Automated sample timetable generation
- Faculty and room overlap validation
- People and subject management
- Classroom overview
- Reports and schedule health snapshot
- Browser localStorage persistence for login and timetable changes
- Responsive layout, light/dark theme toggle, print/export

## 5. Important notes
This is a frontend prototype intended for demonstration and further development. Authentication is demo-only, data is stored in the browser, and the scheduling generator uses sample rules/data. It is **not production-secure** and does not yet connect to a real database or institutional backend.

For a production deployment, add a backend API, database, secure password hashing, server-side role permissions, audit logs, and a robust constraint-based scheduling engine.

## 6. Project structure

```text
smarttime-website/
├── index.html
├── package.json
├── README.md
└── src/
    ├── App.jsx
    ├── main.jsx
    └── styles.css
```
