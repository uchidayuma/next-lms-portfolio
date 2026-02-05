# Next.js Learning Management System Portfolio

A modern, scalable Learning Management System (LMS) built with Next.js, Prisma, and NextAuth.js. This project demonstrates a production-ready architecture using SQLite for ease of deployment and local development.

## 🚀 Quick Start (Local)

The easiest way to get started is using the helper script. This will install dependencies, set up the SQLite database (with seed data), and start the development server.

```bash
./start-local.sh
```

Or manually:

```bash
npm install
npx prisma generate
npx prisma migrate reset --force  # Resets and seeds the DB
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

### Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `password123` |
| **User** | `demo@example.com` | `password123` |

## 🐳 Docker Support

To run the application in a containerized environment (ensures consistent Node.js version and dependencies):

```bash
# Build and start the container
docker-compose up --build
```

Access the app at [http://localhost:3000](http://localhost:3000).

- **Data Persistence**: The SQLite database (`prisma/dev.db`) and uploaded files (`public/uploads`) are mounted as volumes, so data persists even if you restart the container.

## 🛠️ Technology Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: SQLite (via Prisma ORM)
- **Auth**: NextAuth.js v5 (Credentials Provider)
- **Storage**: Local filesystem (Simulated CDN)

## 📂 Project Structure

```
├── app/                  # Next.js App Router pages
├── components/           # React Components
├── lib/                  # Utilities (DB, Auth)
├── prisma/               # Database Schema & Seed
│   ├── schema.prisma
│   └── seed.ts
├── public/               # Static assets & Uploads
└── ...
```

## License

MIT
