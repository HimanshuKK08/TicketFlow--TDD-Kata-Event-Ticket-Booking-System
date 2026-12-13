# TicketFlow: Event Ticket Booking System

A full-stack event ticket booking application built with **Node.js, Express, MongoDB, React and Vite**. The platform supports authenticated users, role-based event administration, event discovery, ticket booking, booking history and cancellation.

The project was developed incrementally, with the backend established and tested before frontend integration. Backend features were implemented using a **test-driven development (TDD)** workflow: define expected behaviour with tests, confirm the tests fail for the intended reason, implement the feature, then refactor while preserving passing tests.

---

## Demo admin credentials

Use the following credentials to sign in with the admin account:

- **Email:** `jack.sparrow@captain.com`
- **Password:** `jacksparrow`

These credentials are intended for the demonstration environment. Change the password and avoid publishing real production credentials in a public repository.

## Contents

- [Overview](#overview)
- [Core capabilities](#core-capabilities)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Frontend design](#frontend-design)
- [Data model](#data-model)
- [Booking and inventory consistency](#booking-and-inventory-consistency)
- [API overview](#api-overview)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Seed data](#seed-data)
- [Testing and verification](#testing-and-verification)
- [Development process](#development-process)
- [My AI Usage](#my-ai-usage)
- [Known implementation notes](#known-implementation-notes)

---

## Overview

The application provides two primary roles:

- **User:** browse and search events, book tickets, view personal bookings and cancel eligible bookings.
- **Admin:** create, update and delete events, and increase event ticket capacity.

Event inventory is maintained on the event record. A booking stores references to the user and event, along with a snapshot of the event and pricing information at the time of booking. This keeps historical booking details meaningful even if the original event is later edited.

## Core capabilities

### Authentication and authorization

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication for protected endpoints.
- Role-based access control for administrative operations.

### Event management

- Admin-controlled event creation, updating and deletion.
- Publicly retrievable event listings for authenticated users.
- Search and filtering by event name, venue, category, date range and ticket-price range.
- Automatically generated, unique six-character alphanumeric event codes.
- Capacity management, including a dedicated add-seats operation.
- Event lifecycle derived from event start and end times: upcoming, ongoing and past. Expired events are excluded from normal retrieval and are eligible for TTL cleanup after the configured retention period.

### Booking management

- Book one or more tickets for an eligible event.
- View the authenticated user's booking history.
- Cancel an eligible booking before the event starts.
- Restore the cancelled booking's ticket quantity to event availability.
- Preserve the event and price snapshot recorded at booking time.

### Demo readiness

- Seed data is inserted only when the database contains no events.
- A populated database is not repeatedly seeded, preventing duplicate demo events on ordinary restarts.
- Demo records make the event discovery experience visible immediately when an examiner starts with a fresh database.

### Frontend experience

- Full-width, responsive, light-only interface built around a ticket-stub visual style.
- Sticky header with event-name search and a profile menu for My Bookings, Manage Events (admins only) and Log out.
- "In demand" carousel of up to five bookable events, ranked by how full they are and how soon they start.
- Category chips, Upcoming/Past/All toggle and filters for venue, price range and date range.
- Event cards with category gradients, date tile and a seat bar showing booked and remaining seats.
- Booking panel with a ticket quantity stepper and live total.
- Confirmation animation after booking, and a confirm step and farewell message for cancellation.
- My Bookings grouped into Upcoming, Past and Cancelled.
- Admin event table with add seats, edit and delete actions.
- Split-screen login and registration pages.

---

## Technology stack

| Area              | Technology         |
| ----------------- | ------------------ |
| Backend runtime   | Node.js            |
| Backend framework | Express            |
| Language          | JavaScript         |
| Database          | MongoDB            |
| ODM               | Mongoose           |
| Authentication    | JWT                |
| Password hashing  | bcrypt             |
| Backend testing   | Jest and Supertest |
| Frontend          | React 19           |
| Routing           | React Router v7    |
| Frontend tooling  | Vite 6             |
| Styling           | Tailwind CSS v4    |
| Frontend testing  | Vitest             |
| API communication | HTTP/REST          |

---

## Architecture

The backend uses a layered structure to keep HTTP concerns, business rules and persistence responsibilities separate.

```mermaid
flowchart TD
    Client[React application / API client] --> Routes[Express routes]
    Routes --> Middleware[Authentication, authorization and validation middleware]
    Middleware --> Controllers[Controllers]
    Controllers --> Services[Business logic / services]
    Services --> Models[Mongoose models]
    Models --> DB[(MongoDB)]
```

### Backend responsibilities

- **Routes:** define API paths and connect them to middleware and controllers.
- **Middleware:** handle authentication, authorization and request-level checks.
- **Controllers:** translate HTTP requests into service calls and format responses.
- **Services:** contain application rules and coordinate database operations.
- **Models:** define MongoDB document structure, validation and indexes.
- **Configuration and utilities:** centralize environment configuration, database setup and shared helpers.
- **Tests:** verify endpoint behaviour, permissions, validation and business invariants.

The frontend is a React single-page application built separately from the backend. It consumes the backend API rather than duplicating its business rules. The backend remains authoritative for permissions, event eligibility, ticket availability, pricing and booking state.

### Typical request flow

1. The client sends an HTTP request.
2. Express routes apply the relevant middleware.
3. Authentication middleware verifies the JWT where required.
4. Authorization and validation checks run.
5. The controller delegates business work to the service layer.
6. Services interact with Mongoose models and MongoDB.
7. A consistent HTTP response is returned to the client.

---

## Frontend design

The interface uses a three-colour, light-only theme.

| Role      | Colour                  | Use                         |
| --------- | ----------------------- | --------------------------- |
| Base      | `#F8F7FC` (white cards) | Page background             |
| Secondary | `#211C4E` (indigo)      | Header, headings and text   |
| Accent    | `#D6336C` (rose)        | Primary actions and urgency |

Gradients blend only these colours. **Bricolage Grotesque** is used for headings and event names, and **Figtree** for body text. Events have no images, so cards use typography, gradients, category patterns and icons. Animations are subtle and respect the reduced-motion setting.

The carousel ranks events with this score:

```text
0.6 × (1 − availableSeats / totalSeats) + 0.4 × max(0, 1 − daysUntilStart / 14)
```

---

## Data model

The main persisted entities are **User**, **Event** and **Booking**.

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : receives

    USER {
        ObjectId _id
        string name
        string email
        string password
        string role
    }

    EVENT {
        ObjectId _id
        string eventCode
        string name
        string venue
        string category
        datetime startDateTime
        datetime endDateTime
        number ticketPrice
        number totalSeats
        number availableSeats
        datetime expiresAt
    }

    BOOKING {
        ObjectId _id
        ObjectId user
        ObjectId event
        number tickets
        number pricePerTicket
        number totalAmount
        datetime bookingDate
        string status
        object eventSnapshot
    }
```

The diagram is a conceptual overview; the actual Mongoose schemas in the repository define the precise fields, constraints and indexes.

### User

Stores account credentials and role information. Passwords are hashed before persistence; the plaintext password is never stored.

### Event

Stores event information and ticket inventory. `totalSeats` represents the event's capacity, while `availableSeats` represents the remaining inventory.

The public event code is separate from MongoDB's `_id`. The public code is generated by the application and protected by a uniqueness constraint.

Event status is derived from the event's start and end times rather than being treated as an independently editable status field. Expiry is also handled through an `expiresAt` value and a MongoDB TTL index. Since TTL deletion is asynchronous, normal retrieval logic must also exclude expired records rather than relying on physical deletion alone.

### Booking

A booking references both its user and event. It also stores:

- Ticket quantity.
- Price per ticket at booking time.
- Total amount charged/calculated for the booking.
- Booking date and status.
- An event snapshot containing the relevant event details at booking time.

The snapshot prevents later event edits from rewriting the historical details shown in a user's booking history.

---

## Booking and inventory consistency

Booking is the most consistency-sensitive part of the application. The implementation uses **MongoDB transactions** so that a booking record and its corresponding inventory change succeed or fail together.

### Booking flow

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant DB as MongoDB

    User->>API: Request booking (event ID, ticket quantity)
    API->>API: Authenticate and validate request
    API->>DB: Start transaction
    API->>DB: Conditionally decrement available seats
    DB-->>API: Inventory update result
    API->>DB: Create booking with event snapshot
    API->>DB: Commit transaction
    API-->>User: Booking confirmation
```

The inventory decrement is conditional on sufficient availability. This prevents two concurrent requests from successfully reserving the same remaining tickets. If booking creation fails after the inventory update, the transaction is aborted so the inventory change is not left behind.

### Cancellation flow

Cancellation is also transactional:

1. Confirm that the booking belongs to the authenticated user.
2. Confirm that it is still confirmed and that the event has not started.
3. Mark the booking as cancelled.
4. Restore the ticket quantity stored on the booking to the event's `availableSeats`.
5. Commit both changes together.

The client does not supply the quantity to restore. The server uses the persisted booking quantity, preventing a client from manipulating inventory during cancellation. Repeated cancellation is rejected, so seats cannot be restored twice.

**Deployment requirement:** MongoDB transactions require a replica-set or sharded deployment. A standalone MongoDB server does not support multi-document transactions. Configure local and test databases accordingly; do not silently fall back to non-transactional booking behaviour.

---

## API overview

All API routes are prefixed with `/api`. The following table summarizes the principal endpoints implemented in the backend.

| Method | Endpoint                    | Purpose                              | Access        |
| ------ | --------------------------- | ------------------------------------ | ------------- |
| POST   | `/api/auth/register`        | Register an account                  | Public        |
| POST   | `/api/auth/login`           | Log in and receive a token           | Public        |
| GET    | `/api/events`               | Retrieve events                      | Authenticated |
| GET    | `/api/events/search`        | Search/filter events                 | Authenticated |
| POST   | `/api/events`               | Create an event                      | Admin         |
| PUT    | `/api/events/:id`           | Update an event                      | Admin         |
| DELETE | `/api/events/:id`           | Delete an event                      | Admin         |
| POST   | `/api/events/:id/add-seats` | Increase event capacity              | Admin         |
| POST   | `/api/events/:id/book`      | Book tickets                         | Authenticated |
| GET    | `/api/bookings/me`          | Retrieve the current user's bookings | Authenticated |
| POST   | `/api/bookings/:id/cancel`  | Cancel an eligible booking           | Booking owner |

Protected requests use the bearer token returned by login:

```http
Authorization: Bearer <JWT>
```

### Important business rules

- Only admins can create, update, delete or add seats to events.
- Ticket quantities must be positive integers.
- A booking cannot exceed currently available inventory.
- Events that have already started cannot be booked.
- A booking can only be cancelled by its owner and before the event starts.
- A cancelled booking cannot be cancelled again.
- Invalid booking or cancellation operations must not leave partial inventory changes.

For exact validation messages, status codes and payload examples, refer to the implementation and automated API tests.

---

## Getting started

### Prerequisites

- Node.js and npm.
- MongoDB configured as a replica set for transaction-backed booking and cancellation.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/HimanshuKK08/TicketFlow--TDD-Kata-Event-Ticket-Booking-System
```

### 2. Install dependencies

Install backend and frontend dependencies in their respective directories:

```bash
cd backend
npm install
```

```bash
cd ../frontend
npm install
```

### 3. Configure environment variables

```env
MONGO_URI=mongodb://localhost:27017/event_ticket_booking
PORT=5000
JWT_SECRET=your_own_secure_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```
Generate your own secure JWT secret and add it to the backend .env file before starting the application.

### 4. Start the backend

```bash
cd backend
npm run dev
```

### 5. Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Vite prints the local frontend URL in the terminal. The frontend API base URL must point to the running backend, using the configuration expected by the frontend.

---

## Environment configuration

Keep secrets in local environment files and provide safe placeholders in `.env.example`.

| Configuration         | Purpose                                      |
| --------------------- | -------------------------------------------- |
| Server port           | Port used by the Express server              |
| MongoDB URI           | Connection string for the MongoDB deployment |
| JWT secret            | Signs and verifies authentication tokens     |
| Frontend API base URL | Backend origin used by the React application |

Never commit `.env` files, database credentials, JWT secrets, API keys or other private credentials. For deployment, configure these values through the hosting provider's environment-variable settings.

---

## Seed data

The project includes demo event seeding to make a fresh installation immediately explorable.

The seeding process checks whether event records already exist before inserting demo events. It is intended to populate an empty database, not to reset or overwrite an existing database.

This provides a useful first-run experience for reviewers while allowing normal event creation and management after initialization. Seed data is demonstration content; it should not be treated as production event inventory.

## Demo admin credentials

Use the following credentials to sign in with the admin account:

- **Email:** `jack.sparrow@captain.com`
- **Password:** `jacksparrow`

These credentials are intended for the demonstration environment. Change the password and avoid publishing real production credentials in a public repository.

---

---

## Testing and verification

The backend was developed with Jest and Supertest. Tests cover endpoint behaviour and the business rules that protect authentication, authorization, event management and booking inventory.

### Testing approach

The feature workflow follows TDD:

1. Write tests describing expected behaviour.
2. Run the tests and confirm the new tests fail for the expected reason (RED).
3. Implement the smallest change that satisfies the tests (GREEN).
4. Refactor while keeping the suite passing.
5. Run relevant tests and, at integration milestones, the complete backend suite.

### Areas covered

- Registration, duplicate-account handling, password hashing and login.
- JWT authentication and rejection of unauthorized requests.
- Admin-only event operations.
- Event creation, retrieval, searching, updating and deletion.
- Unique event-code behaviour.
- Event capacity changes and add-seats authorization.
- Booking validation, pricing, record creation and inventory decrement.
- Booking ownership and cancellation eligibility.
- Inventory restoration and prevention of duplicate cancellation.
- Transaction behaviour for booking and cancellation.

### Running backend tests

```bash
cd backend
npm test
```

### Running frontend tests

```bash
cd frontend
npm test
```

Frontend tests use Vitest.

### Test report

```text
Final verification:
- Test Suites: 19 passed, 19 total
- Tests:       194 passed, 194 total
- Test command: npm test
```

```text
Frontend verification:
- Test Files  7 passed (7)
- Tests  37 passed (37)
- Test command: npm test
```

---

## Development process

The project was delivered in the following phases. The phases describe the implementation sequence, not separate deployable applications.

### Phase 1 — Repository and project initialization

- Created a new GitHub repository and cloned it locally.
- Initialized the frontend and backend project structure.
- Configured `.gitignore` and the initial README.
- Established the backend test framework before implementing business features.

**Milestone:** a clean, version-controlled project foundation.

### Phase 2 — Backend foundation

- Established the Express application and server entry points.
- Configured MongoDB connectivity and Mongoose.
- Organized routes, controllers, services, models and middleware.
- Added environment configuration and centralized error handling.
- Verified that the application and database could run before adding business functionality.

**Milestone:** a working backend foundation with a maintainable structure.

### Phase 3 — Authentication (TDD)

- Implemented user registration and login.
- Added password hashing and JWT generation.
- Protected private endpoints with authentication middleware.
- Tested successful and invalid registration/login flows, duplicate email handling, password hashing and protected-route access.

**Milestone:** authenticated access and a foundation for role-based authorization.

### Phase 4 — Event management (TDD)

- Implemented event creation, retrieval, search/filtering, updating and deletion.
- Enforced admin-only event-management operations.
- Added unique, automatically generated six-character alphanumeric public event codes.
- Added capacity management and a dedicated add-seats endpoint.
- Implemented event lifecycle and expiry handling.
- Tested role restrictions, event-code uniqueness, search criteria and capacity rules.

**Milestone:** event inventory and administration available through the API.

### Phase 5 — Booking functionality

- Added a dedicated Booking model referencing User and Event.
- Stored booking-time event and price snapshots.
- Implemented ticket booking, booking history and cancellation.
- Used MongoDB transactions to keep booking records and event inventory consistent.
- Used conditional inventory updates to prevent overselling.
- Restored seats from the persisted booking quantity during cancellation.
- Tested validation, pricing, ownership, cancellation eligibility, duplicate cancellation and inventory integrity.

**Milestone:** transactional booking and cancellation workflows.

### Phase 6 — Backend integration and verification

- Ran backend automated tests at integration milestones.
- Verified API behaviour and authorization.
- Checked database records and inventory before and after booking/cancellation.
- Addressed integration issues before beginning frontend work.

**Milestone:** backend functionality verified as the contract for frontend integration.

### Phase 7 — Frontend development

- Built the React single-page application using Vite.
- Implemented layout, routing, authentication state and the booking, history, cancellation and admin flows.
- Redesigned the interface with a three-colour theme, profile menu, carousel, ticket-style cards and booking panel.
- Added a second visual pass with gradients, subtle animations and a compact filter toolbar.
- Fixed UI issues found in manual review, such as an unreadable ticket quantity and a misleading "100% booked" label.

The frontend was developed with AI assistance. The backend API and its business rules remained the integration contract.

**Milestone:** a user-facing application connected to the backend.

### Phase 8 — End-to-end testing

- Verified complete user journeys across frontend and backend.
- Checked booking and cancellation effects on available inventory.
- Verified admin and unauthorized-user journeys.
- Checked that frontend actions reflect backend responses rather than relying on client-side assumptions.

**Milestone:** end-to-end application behaviour checked across the main workflows.

### Phase 9 — Final deliverables

- Prepared project documentation.
- Prepared screenshots and a final test report.
- Organized AI prompts and usage history for submission.
- Reviewed Git history and final repository contents.
- Prepared the public repository or Git bundle as required.

**Milestone:** a reviewable and reproducible project submission.

---

## My AI Usage

AI tools were used as development assistants, not as substitutes for implementation verification.

### Tools and how they were used

- **ChatGPT:** assisted with architecture discussions, implementation planning, test-first prompts, backend design reviews, debugging guidance and documentation.
- **Gemini through Antigravity:** assisted with repository-level implementation, test creation, refactoring and code changes based on the prompts and constraints, including building the frontend UI.
- **Claude:** helped define the visual direction, wrote the UI prompts given to Antigravity, reviewed its implementation plan and screenshots, helped diagnose UI issues and helped update this README.

### Verification and history

Generated changes were checked against the existing architecture, tests and expected application behaviour. The `prompts/` directory holds the chat history exactly as exported by each tool.

---

## Known implementation notes

- **Transactions:** booking and cancellation require a MongoDB replica set or sharded cluster. Do not disable transactions to make a standalone local database appear to work.
- **Inventory:** `availableSeats` is the remaining quantity; `totalSeats` is the event capacity. Booking decreases availability, cancellation restores it, and adding capacity increases both values.
- **Historical data:** booking snapshots preserve event and price details from the time of booking.
- **Event expiry:** MongoDB TTL cleanup is asynchronous. Application queries must independently exclude expired events.
- **Seed data:** demo events are inserted only when the database has no events; seeding should not overwrite reviewer-created records.

---

## Repository

- **GitHub:** `https://github.com/HimanshuKK08/TicketFlow--TDD-Kata-Event-Ticket-Booking-System`
