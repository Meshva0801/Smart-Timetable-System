# Smart Timetable Allotment System

**Live Application:** https://smart-timetable-eta.vercel.app

A full-stack **MERN** academic timetable generation, biometric authentication, and attendance management web platform deployed as a unified monorepo on **Vercel Serverless Functions** + **MongoDB Atlas**.

---

## Live Deployment

- **Production URL:** [https://smart-timetable-eta.vercel.app](https://smart-timetable-eta.vercel.app)
- **Portals:** Admin (`/admin/login`), Faculty (`/faculty/login`), and Student (`/student/login`)

---

## Key Features

- **Constraint-Based Timetable Engine (`TimetableEngine`):** Automatically generates conflict-free Monday–Saturday (8 periods/day, Period 4 fixed break) schedules, allocating contiguous 2-period laboratory blocks before 1-period theory sessions while preventing faculty, classroom, and laboratory double-booking.
- **Interactive Manual Slot Editor:** Review detected clashes and edit, mark break, or clear individual schedule slots before publishing live to Faculty and Student portals.
- **Biometric Face ID & Dual Credential Authentication:**
  - Role-specific portals (`admin`, `faculty`, `student`) with email or student enrollment/roll number password login (`bcryptjs` + 7-day JWT).
  - Client-side **128-D facial recognition (`face-api.js`)** via WebRTC webcam with password-verified enrollment and Euclidean distance matching (`<= 0.6`).
- **Digital Attendance & Student Analytics:** Faculty roll-call marking (`Present` / `Absent` / `Late`) per subject, date, period, and division with duplicate-session prevention and automatic student percentage tracking.
- **Multi-Format Reports & Exports:** Live report previews and instant exports to **PDF** (`PDFKit`), **Excel** (`.xlsx` via `ExcelJS`), and **CSV** (`PapaParse`) for timetables, faculty workload, attendance summaries, room utilization, and audit logs.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 4, Chart.js, Axios, Framer Motion, `face-api.js`
- **Backend:** Node.js, Express.js 4, Mongoose 8, `bcryptjs`, `jsonwebtoken`, Helmet, PDFKit, ExcelJS
- **Database:** MongoDB Atlas
- **Deployment:** Vercel (`@vercel/static-build` + `@vercel/node` via `vercel.json` and `api/index.js`)

---

## Local Setup

```bash
# Install root, backend, and frontend dependencies
npm run install-all

# Create backend/.env with MONGODB_URI, JWT_SECRET, JWT_EXPIRE, PORT=5000

# Run backend and frontend concurrently (Frontend: :3000, API: :5000)
npm run dev

# Or run separately
npm run backend
npm run frontend
```

---

## Documentation & Team

- **Project Report:** `Smart_Timetable_Allotment_System_Documentation.docx`
- **Diagrams & Live Screenshots:** `docs/diagrams/` & `docs/screenshots/`
- **Authors:** Andharia Devarshi Mandar (`B01`) & Patel Meshvaben Kalpeshkumar (`B29`) — L.J. University (M.Sc. IT Integrated, Semester V)
- **Guided By:** Prof. Ankur Dey
