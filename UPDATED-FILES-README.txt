Round 10 — Create account, Troubleshooting steps, Assisted by (IT), IT KPIs + Excel

1) CREATE ACCOUNT (Super Admin > Users > "Create account")
   - First/middle/last name, department, role (Employee / IT Admin / Super Admin). Username is generated (JCGOCO; a number is added if taken).
   - IT roles need a temporary password (Generate button). After creating, a screen shows the username + password with Copy buttons (shown once).
     IT staff must change the password at first sign-in.

2) REPORT FIELDS
   - ISSUE: the request description.
   - TROUBLESHOOTING STEPS: open a request > "Troubleshooting steps" panel > write > Save steps.
       A request cannot be marked Resolved until steps are written (typed steps are saved together with Resolved).
       The requester can read the steps (read-only).
   - ASSISTED BY (IT name):
       IT Admin accounts: automatic (the person who replies / updates the request).
       SUPER ADMIN account (shared by IT staff): a dropdown at the END of the Service Requests table (and inside the request panel)
       to choose the IT person. There is also an "All IT staff" filter to generate a report per person.

3) IT KPIs  (Reports & Analytics > "IT performance KPIs")
   - Team cards: Resolution rate, Avg. first response, Resolved within SLA, Troubleshooting documented.
   - Table "Performance by IT staff" (+ Team total) and chart "Resolved by IT staff". Follows the date range selector.
   - Targets (lib/kpi.js > SLA_TARGETS): first response / resolution — Critical 15 min / 4 hrs, High 30 min / 8 hrs,
     Medium 2 hrs / 24 hrs, Low 4 hrs / 3 days. Green >= 90%, amber >= 75%. Edit the numbers in lib/kpi.js to match your policy.

4) EXCEL (.xlsx, 3 sheets) — from Service Requests and from Reports & Analytics ("Export Excel")
   - "KPI Summary": team KPIs with Met / Watch / Below target, SLA targets, notes.
   - "IT Performance": one row per IT staff + Team total (same KPIs as the page).
   - "Requests": ticket, dates, reporter, dept, priority, status, ISSUE, TROUBLESHOOTING STEPS, ASSISTED BY (IT),
     first response, resolution time, within SLA. Filter + frozen header.
   - Service Requests export = the rows currently filtered. Analytics export = requests created in the selected period.
   - Replaces the old .xls (HTML) export. Real .xlsx: opens without the "format doesn't match" warning.

RUN
  backend:   php artisan migrate        # adds troubleshooting_steps, assisted_by, assisted_by_name to service_requests
  frontend:  npm install                # new dependency: exceljs (loaded only when you press Export)
             npm run dev   (or npm run build:lan)

NOTES
  - KPI times are calendar time (24/7) from when the request was filed.
  - Old tickets: those worked by a regular IT Admin are credited to that person automatically (migration). Others show "Not specified"
    until the Super Admin picks a name.
  - deploy/LAN-DEPLOY.md: corrected a wrong tip. On Windows `php artisan serve` is single-threaded (PHP_CLI_SERVER_WORKERS only works on Linux/macOS);
    use Apache/XAMPP/Laragon when many people use it at once.

BACKEND FILES: database/migrations/2026_11_05_000001_*.php, Models/ServiceRequest.php, Models/User.php,
  Controllers/Api/ServiceRequestController.php, Controllers/Api/AdminController.php, routes/api.php
FRONTEND FILES: package.json, package-lock.json, App.jsx, lib/{kpi,exportExcel,password}.js, components/{AssistedBySelect,CreateUserDialog,ReportModal}.jsx,
  pages/{AdminAnalytics,AdminReports,AdminUsers}.jsx, lib/format.js
