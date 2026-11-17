# System Architecture Documentation

## Technical Stack & Modules

The platform is designed around a modern headless decoupled architecture:

```
[ Next.js 15 App Router Frontend ]
             │
             │ HTTPS / JSON REST API
             ▼
[ NestJS 11 Application Gateway ]
  ├── Auth Guard & JWT Passport
  ├── Validation Pipe (DTOs)
  ├── Business Domain Services
  └── Prisma ORM Client
             │
             │ Connection Pool
             ▼
[ PostgreSQL 17 Relational DB ]
```

## Extensibility for Future Phases
1. **Python NLP / Transcription Engine (Phase A & B)**:
   - Python FastAPI microservice will consume consultation audio files and interface with Google Cloud Speech-to-Text.
   - Processed transcripts and suggested symptom entities will be sent via webhook or gRPC to the NestJS backend.
2. **Flutter Mobile Application (Phase D)**:
   - Reuses identical NestJS REST endpoints (`/api/v1/*`) and JWT authentication.
   - Shared data contracts ensure cross-platform parity between web and mobile doctors.

