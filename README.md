# Siddha Healthcare Management Platform (`siddha-health-platform`)

An enterprise-grade, clinical SaaS web application for Siddha medical practitioners, combining classical Siddha nosology and phytotherapy with modern electronic health records (EHR), consultation management, and treatment monitoring.

> **Notice**: The working product name "SiddhaCare" is strictly temporary. Branding is centrally configured via `frontend/src/config/branding.ts` and environment variables.

---

## Architecture Overview

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Recharts
- **Backend**: NestJS 11, TypeScript, REST API architecture, Prisma ORM 6
- **Database**: PostgreSQL 17 (3NF Normalized, 23 Entities)
- **Design System**: Forest Green (`#103D2F`), Deep Green (`#092C23`), Emerald (`#16834A`), Warm Ivory (`#F7F5EF`)

---

## Directory Layout

```
siddha-health-platform/
├── backend/            # NestJS 11 REST API & Prisma schema
├── frontend/           # Next.js 15 clinical dashboard & UI system
├── docs/               # Architecture, database ERDs, API specifications
└── docker-compose.yml  # Multi-container orchestration
```

---

## Getting Started

### Prerequisites
- Node.js v20+ (v24 recommended)
- PostgreSQL 17
- npm or pnpm

### Quick Setup

1. **Database Setup**:
   Ensure PostgreSQL is running on `localhost:5432` with database `siddha_health_db`.

2. **Backend**:
   ```bash
   cd backend
   npm install
   npx prisma migrate dev
   npx prisma db seed
   npm run start:dev
   ```

3. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

