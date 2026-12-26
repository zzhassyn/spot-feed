# SpotFeed

<p align="center"><strong>Local feed for browsing, filtering, and managing discounts, promo codes, events, and city announcements.</strong></p>

<p align="center">
  <img alt="Node.js 20+" src="https://img.shields.io/badge/Node.js-20%2B-171614">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-171614">
  <img alt="ES Modules" src="https://img.shields.io/badge/Modules-ESM-1F5C35">
  <img alt="REST API" src="https://img.shields.io/badge/API-REST_JSON-C83E1D">
</p>

<p align="center">
  <a href="#overview">Overview</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#api">API</a> &middot;
  <a href="#repository-structure">Structure</a>
</p>

## Overview

**SpotFeed** brings local discounts, promo codes, community events, and neighborhood announcements into a single searchable feed.

- **Unified feed:** browse deals in grid or list view, filter by type, category, status, keyword, or limit, and bookmark posts locally.
- **Full CRUD workflow:** publish new posts, copy promo codes in one click, edit or pause existing posts, look up posts by ID, and delete entries with confirmation.
- **Structured Express 5 API:** MVC layout with ES modules, custom request logging, route-level ID validation, request body validation, JSON 404 handling, and centralized error handling.
- **Ready to scale:** deal records already carry `organizer`, `sourceType`, and `verified` fields for future database storage and company accounts.

**Team:** [Zhalynuly Zhassyn](https://github.com/zzhassyn) &middot; [Rashadinov Dossymzhan](https://github.com/dosikkkkk) &middot; [Dastan Abdashim](https://github.com/norkotikkz-ops)

## Architecture

```mermaid
flowchart LR
    Client["Client (fetch)"] --> JSON["express.json()"]
    JSON --> Logger["logger"]
    Logger --> Router["/api/deals Router"]
    Router --> ValId["validateId"]
    ValId --> Controller["deals.controller.js"]
    Controller --> Model["deal.model.js"]
    Model --> Controller
    Controller --> Response["JSON Response"]
    Router -. "unmatched" .-> NotFound["notFound (404)"]
    Controller -. "error" .-> ErrHandler["errorHandler (400 / 500)"]
```

## Quick Start

Requires **Node.js 20+**.

```bash
cd server
npm ci
npm run dev
```

For standard startup without file watching:

```bash
npm start
```

Open `http://localhost:3000` in your browser (default port `3000`, override with `PORT`).

## API

Full endpoint specifications and `curl` examples are documented in [`server/README.md`](server/README.md).

| Method | Path | Purpose | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/deals` | List deals (`search`, `type`, `category`, `active`, `limit`) | `200`, `400`, `500` |
| `GET` | `/api/deals/:id` | Get a single deal by numeric ID | `200`, `400`, `404`, `500` |
| `POST` | `/api/deals` | Create a new deal | `201`, `400`, `500` |
| `PATCH` | `/api/deals/:id` | Update one or more fields of a deal | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/deals/:id` | Delete a deal | `204`, `400`, `404`, `500` |

## Repository Structure

| Path | Description |
| :--- | :--- |
| [`client/`](client) | Web client (HTML, CSS, vanilla JS using `fetch`, served via `express.static`). |
| [`server/src/app.js`](server/src/app.js), [`server/src/server.js`](server/src/server.js) | Express 5 application setup and server startup entry point. |
| [`server/src/routes/`](server/src/routes) | Express router connecting `/api/deals` paths and middleware to controllers. |
| [`server/src/controllers/`](server/src/controllers) | Input validation, controller handlers, and HTTP responses. |
| [`server/src/models/`](server/src/models) | In-memory deals store with seed entries and CRUD helpers. |
| [`server/src/middleware/`](server/src/middleware) | Request logger, ID validator, JSON 404 handler, and 4-parameter error handler. |
| [`server/README.md`](server/README.md) | Server setup guide, endpoint reference, and `curl` example. |
