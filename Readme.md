# Event Ticket Booking System

Full-Stack Event Ticket Booking System built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB using Test-Driven Development (TDD).

## Project Structure

- `backend/` — Node.js + Express + Mongoose API with Jest & Supertest
- `frontend/` — React + Vite + Tailwind CSS + React Router application
- `prompts/` — Prompt logs / documentation
- `screenshots/` — Application screenshots

## Getting Started

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Automatic Sample Event Seeding

- On startup (outside `NODE_ENV=production` and unless `DISABLE_SAMPLE_SEED=true`), the backend automatically seeds **12 sample events** when it starts with an empty `events` collection.
- These sample events span multiple categories (`concert`, `sports`, `conference`, `theatre`, `Workshop`, `Standup Comedy`), prices (including a free event), and seat availability levels with dates generated dynamically relative to the current date so they remain upcoming.
- Existing database records are preserved: if any events already exist in MongoDB, seeding is skipped so restarting the backend never inserts duplicate sample events or overwrites user-created events.
- A fresh local setup does not require manually inserting event documents into MongoDB.

### Running Tests

```bash
cd backend
npm test
```

```bash
cd frontend
npm test
```
