# SpotFeed Server

## 1. Product Overview

**SpotFeed** is a web application for browsing, filtering, publishing, and managing local discounts, promo codes, events, and community announcements.

**Team:**
- Zhalynuly Zhassyn (`@zzhassyn`)
- Rashadinov Dossymzhan (`@dosikkkkk`)
- Dastan Abdashim (`@norkotikkz-ops`)

## 2. Setup and Run

- **Node.js:** v20+ (tested on Node.js 24)
- **Default port:** `3000` (override with the `PORT` environment variable)

```bash
cd server
npm ci
npm run dev
```

For production startup without file watching:

```bash
npm start
```

Once running, open `http://localhost:3000` in a browser to use the web client or send API requests to `http://localhost:3000/api/deals`.

## 3. Endpoints

| Method | Path | Request Body | Success Code | Error Codes |
| :--- | :--- | :--- | :---: | :---: |
| `GET` | `/api/deals` | None (query params: `search`, `type`, `category`, `active`, `limit`) | `200` | `400` |
| `GET` | `/api/deals/:id` | None | `200` | `400`, `404` |
| `POST` | `/api/deals` | JSON object (`title`, `type`, `category`, `organizer`, `discountPercent`; `promoCode` required when `type` is `"promo"`; optional `description`, `expiresAt`, `isActive`, `sourceType`, `verified`) | `201` | `400` |
| `PATCH` | `/api/deals/:id` | JSON object with one or more updatable fields | `200` | `400`, `404` |
| `DELETE` | `/api/deals/:id` | None | `204` | `400`, `404` |

All error responses use the JSON format `{ "error": "Message" }`. Unknown routes return `404` JSON, invalid JSON payloads return `400` JSON, and unexpected server errors return `500` JSON.

## 4. Folder Structure

```text
server/
├── src/                # Application source files (app.js, server.js)
│   ├── routes/         # Express routers mapping URLs and middleware to controllers
│   ├── controllers/    # Request validation, handler logic, and HTTP responses
│   ├── models/         # In-memory deals store and CRUD helper functions
│   └── middleware/     # Custom request logger, ID validator, 404 handler, and error handler
├── package.json        # Package metadata, scripts, and dependencies
├── package-lock.json   # Pinned dependency tree for reproducible installs
└── README.md           # Server setup and API reference
```

## 5. Example Request & Response

```bash
curl -X POST http://localhost:3000/api/deals \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Evening Coffee 20% Off",
    "type": "promo",
    "category": "food",
    "organizer": "Brew House",
    "discountPercent": 20,
    "promoCode": "BREW20",
    "description": "Valid after 6 PM on all espresso drinks.",
    "expiresAt": "2027-03-15"
  }'
```

Response (`201 Created`):

```json
{
  "id": 7,
  "title": "Evening Coffee 20% Off",
  "type": "promo",
  "category": "food",
  "organizer": "Brew House",
  "discountPercent": 20,
  "promoCode": "BREW20",
  "description": "Valid after 6 PM on all espresso drinks.",
  "expiresAt": "2027-03-15",
  "isActive": true,
  "sourceType": "community",
  "verified": false,
  "createdAt": "2026-12-26T07:52:41.505Z"
}
```
