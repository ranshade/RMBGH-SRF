RMBGH SRF - UPDATED FILES

Copy the frontend/ and backend/ folders into the matching folders of your project and replace the existing files.

Updates:
- Replaced the Edit name text button with a pencil icon before the delete action.
- Pencil opens a shadcn-style dialog with required validation for the display name.
- Styled account role dropdowns and added an access-role dialog.
- Added Employee, IT Admin, and Super Admin roles.
- IT Admin accounts can sign in with a password and handle service requests/chat with end users.
- IT Admins can access Service Requests and Reports & Analytics, but not Users, Settings, or Activity Logs.
- Only Super Admin can manage accounts and system settings.
- Requester chat header aliases: Colin Arias -> Colin; Sharmaine Banquiles -> Ransh; John Carlo Goco -> JC.

IMPORTANT:
- After replacing files, run `php artisan optimize:clear` in backend.
- Existing user accounts must be assigned the IT Admin role in Super Admin > Users.
- Set a password (minimum 10 characters) when assigning IT Admin or Super Admin.
- Then IT staff sign in using the IT Admin Login option.

Validation performed: PHP syntax checks passed. Frontend production build could not be run in this environment because the uploaded node_modules contains Windows-only native binaries; run `npm install` (or `npm ci`) then `npm run build` in your local frontend folder.
