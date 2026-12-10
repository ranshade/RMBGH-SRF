# RMBGH ICS — Bug Reports (Full Stack)

```text
service-request-portal/
├── frontend/   # Vite + React + Tailwind CSS (Poppins, black/white ICS look)
└── backend/    # Laravel API + MySQL via XAMPP
```

## What changed
The UI now follows the ICS Bug Reports design:
- **Employee** (`MyReports`): "File a Bug Report" modal (issue, optional screenshot, severity), "My Reports" list, and a chat modal with a live elapsed-time pill and **Mark as Resolved**.
- **IT Super Admin** (`AdminReports`): sidebar + header, filters (search / status / severity / date range), reports table, chat modal with status dropdown, and **Generate Report** (CSV of the filtered list).
- Everyone now **signs in** (name and department on the form come from the account). The old public "no login" ticket lookup was removed.

## Requirements
PHP 8.2+, Composer, XAMPP MySQL, Node.js + npm.

## 1. Database
Start MySQL in XAMPP, create `service_request_portal` (`utf8mb4_unicode_ci`).

## 2. Backend
```bash
cd backend
composer install
copy .env.example .env
php artisan key:generate
```
Fill in `.env` (`IT_ADMIN_*`, optional `DEMO_EMPLOYEE_*`, DB settings), then:
```bash
php artisan migrate --seed
php artisan storage:link      # needed so screenshots can be viewed
php artisan serve --host=127.0.0.1 --port=8000
```
Already ran the old migrations? Just run `php artisan migrate` again. A new migration adds `severity`, `reporter_id`, `screenshot_path`, `resolved_at`. Make sure employee accounts have `role = employee` (the users table defaults to `it_super_admin`).

## 3. Frontend
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open `http://localhost:5174`. Put your emblem at `frontend/public/rmbgh-logo.png` (a placeholder shows until then).

## API
| Method | Route | Who |
|---|---|---|
| POST | `/api/login` | anyone |
| GET | `/api/me`, POST `/api/logout` | signed in |
| GET | `/api/reports` | my reports |
| POST | `/api/reports` (multipart: description, severity, screenshot?) | signed in |
| GET | `/api/reports/{ticket}` | owner or admin |
| POST | `/api/reports/{ticket}/messages` | owner or admin |
| POST | `/api/reports/{ticket}/resolve` | owner or admin |
| GET | `/api/admin/reports` (status, severity, from, to, search) | admin |
| PATCH | `/api/admin/reports/{ticket}` (status) | admin |

## Notes
- Severity options: Low, Medium, High, Critical (labels in `frontend/src/lib/format.js`).
- Sidebar items other than Bug Reports are visual placeholders (they show a toast).
- Before real use: HTTPS, audit logs, upload scanning, security review. Avoid patient data in reports.
