# Frontend Assignment – State Management & Design Exercise

This repository contains a small, intentionally simplified Next.js + Redux example.

The purpose of this exercise is to understand how you reason about state changes, data flow, and maintainability when working with an existing system.

---

## Duration
**45–60 minutes max** 

---

## What’s provided
- A minimal Next.js app using the App Router
- A Redux slice managing subscriptions
- A mock backend API implemented using Next.js route handlers

---

## API details (important)

The backend API is already implemented and should be treated as **fixed**.

### API code location
/app/api/subscriptions/route.ts

### API URL (when running locally)
/api/subscriptions

### API behavior
- **GET /api/subscriptions**  
  Returns the current list of subscriptions

- **POST /api/subscriptions**  
  Adds a new **active** subscription

- **PATCH /api/subscriptions**  
  Cancels one active subscription (if present)

### Data storage
The data is stored **in memory on the server** (module-level variable).

This means:
- Data resets when the dev server restarts
- It is not persisted in a database
- This is intentional for the purpose of the exercise

Please do **not** modify the API code.

---

## Your tasks (mandatory)

1. Review the existing frontend and state management logic.
2. Add UI controls to:
   - add an active subscription
   - cancel a subscription
3. Ensure the UI state stays consistent with the API responses.
4. Identify and explain any **design or state-related issues** you notice.

**Note:** Please ensure your code is well-documented with clear comments explaining your approach and any complex logic.

---

## Important note

If you do not immediately notice any issues, try adding a way to  
**cancel a specific subscription from the list**.

---

## Guidelines
- Minimal changes are preferred over large refactors.
- There is no single correct solution.
- Please explain *why* you made the changes you did.
- You may update this README if required to document your changes.

---

## Submission
- Fork this repository and share the link on email.

---

## Optional
If you had more time, briefly mention what you would improve next and why.

## What I changed (implementation notes)

- Added UI controls:
  - "Add subscription" — uses POST `/api/subscriptions`
  - "Cancel" button for each subscription — performs an optimistic cancellation for that specific item,
    then calls PATCH `/api/subscriptions` and re-fetches the authoritative list.

- State changes:
  - Introduced `addSubscription` and `cancelSubscription` async thunks.
  - Introduced `optimisticCancel` reducer to immediately show the user's chosen cancellation.
  - Added `adding`, `cancelling`, and `error` flags for clearer UI state.

## Design / state-related issues noticed

- **Server API limitation:** `PATCH /api/subscriptions` cancels one active subscription but does not accept an `id`. This makes "cancel specific subscription" ambiguous server-side. Workarounds in the frontend:
  1. Optimistic UI for a chosen id and then re-sync the authoritative list from server.
  2. If this was a production API, the server should support `PATCH /api/subscriptions/:id` or `DELETE /api/subscriptions/:id`.

- **In-memory server storage:** Data is ephemeral and resets on dev server restart — acceptable for the exercise but not for production.

- **Improvements if more time:**
  - Add tests (unit tests for slice, integration tests for component).
  - Add toasts for success/error.
  - Add proper loading skeletons and accessible focus management.
  - Add type-safe API client wrapper and better error parsing.

## How to run / test

1. `npm install` (if needed)
2. `npm run dev`
3. Open `http://localhost:3000` and exercise "Add subscription" and "Cancel" buttons.