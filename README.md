# SkillSwap — Student Skill Exchange Platform

SkillSwap is a full-stack peer-to-peer student skill exchange platform where students can both teach skills they know and learn skills they want.

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, Material UI, React Router, Axios, Context API, Recharts, Socket.IO Client
- **Backend:** Node.js, Express.js, Socket.IO, Express Validator, Multer
- **Database, Auth & Storage:** Supabase PostgreSQL (with Row Level Security), Supabase Auth, Supabase Storage (`avatars` bucket)

## Project Structure

```
skillswap-platform/
├── backend/
│   ├── scripts/
│   │   ├── createAdmin.js        # Secure CLI-only admin creation/promotion
│   │   └── seedDatabase.js       # Seeds skills, demo students, exchanges, sessions, reviews
│   ├── src/
│   │   ├── config/supabase.js    # Supabase anon & service-role clients
│   │   ├── controllers/          # Auth, Users/Matching, Skills, Exchanges, Sessions, Messages, Reviews, Admin
│   │   ├── middleware/           # JWT auth, role guards, validation, error handler
│   │   ├── routes/index.js       # REST API endpoints
│   │   ├── utils/                # Bidirectional skill matching algorithm & notifications
│   │   ├── app.js                # Express app factory
│   │   └── server.js             # HTTP + Socket.IO server
│   ├── tests/                    # Node test suite
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/           # PublicLayout, AppShell, StudentCard, SkillBadge, Modals
│   │   ├── context/              # AuthContext, ThemeContext (Light/Dark), SocketContext
│   │   ├── pages/
│   │   │   ├── public/           # Home, About, Explore Skills, Student Profiles, Detail, Login, Register
│   │   │   ├── student/          # Dashboard, My Profile, My Skills, Skill Matching, Requests, Messages, Sessions, Reviews, Notifications, Settings
│   │   │   └── admin/            # Dashboard, Manage Students, Manage Skills, Manage Requests, Reports, Analytics, Admin Settings
│   └── .env.example
├── supabase/
│   ├── migrations/001_initial_schema.sql
│   └── seed.sql
└── package.json
```

## Setup Instructions

### 1. Configure Supabase
1. Create a project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in Supabase and run `supabase/migrations/001_initial_schema.sql`.
3. Optionally run `supabase/seed.sql` or use the Node seed script below.

### 2. Configure Environment Variables

**`backend/.env`** (copy from `backend/.env.example`):
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_AVATAR_BUCKET=avatars
ADMIN_EMAIL=admin@skillswap.edu
ADMIN_PASSWORD=ChangeMeStrongAdmin123!
ADMIN_NAME=SkillSwap Administrator
```

**`frontend/.env`** (copy from `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Install Dependencies, Seed & Provision Admin
```bash
npm run install:all
npm run seed
npm run create-admin
```
> **Security Note:** Students cannot self-register as admins. Admin accounts are provisioned strictly via `npm run create-admin` using the server-side `SUPABASE_SERVICE_ROLE_KEY`.

### 4. Run Locally
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend & Socket.IO: `http://localhost:5000`

### 5. Run Tests & Production Build
```bash
npm test
npm run build
```
