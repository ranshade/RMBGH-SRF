# LAN Deployment — RMBGH IT Service Request Portal

Goal: buksan ng kahit anong PC sa network ang portal gamit ang IP ng server, e.g. `http://192.168.1.50`.

**Paano gumagana:** ang React app (frontend) ay ibinabalot sa Laravel (`backend/public`), kaya **isang server, isang IP, isang port** lang.
Walang CORS issue at walang kailangang baguhin kapag nagbago ang IP (relative `/api` ang gamit ng app).

---

## 1. Ihanda ang server
1. Hanapin ang LAN IP ng server — Windows: `ipconfig` (IPv4 Address) · Linux: `hostname -I`.
2. **Gawing fixed ang IP** (static IP o DHCP reservation sa router) para hindi magbago.
3. Kailangan: PHP 8.2+ (extensions: mbstring, xml, pdo_mysql, fileinfo), MySQL/MariaDB. Node.js ay para sa pag-build lang (pwedeng sa dev PC mo gawin).

## 2. I-build ang web app (isang command)
```bash
cd frontend
npm install
npm run build:lan
```
Ginagawa nito ang `vite build` at kinokopya ang resulta sa `backend/public` (`assets/`, `spa.html`, logo).
Ulitin ito **tuwing may binago sa frontend**.

## 3. Ilagay ang `backend` folder sa server
Kopyahin ang buong `backend/` (kasama ang `vendor/` at ang bagong `public/`) sa server, e.g. `C:\srf\backend` o `/var/www/rmbgh-srf/backend`.

## 4. I-set ang `backend/.env`
Tingnan ang `deploy/backend.env.lan.example`. Pinakamahalaga:
```
APP_ENV=production
APP_DEBUG=false
APP_URL=http://192.168.1.50
FRONTEND_URL=http://192.168.1.50
DB_DATABASE=srf_db
DB_USERNAME=...   DB_PASSWORD=...
```
(Kung `artisan serve` ang gamit mo, ilagay ang port: `http://192.168.1.50:8000`.)

Gumawa ng database (`srf_db`), tapos sa `backend` folder:
```bash
php artisan migrate --force
php artisan admin:create superadmin      # unang Super Admin (magse-set ka ng password)
php artisan config:cache && php artisan route:cache
```

## 5. Patakbuhin

### Option A — Mabilis (artisan serve)
```bash
phphp artisan serve --host.0.0.0.0 --port=8001
```
Buksan sa ibang PC: `http://192.168.1.50:8000`
- ⚠️ **Sa Windows, single-threaded ang `php artisan serve`** (hindi gumagana ang `PHP_CLI_SERVER_WORKERS` doon — sa Linux/macOS lang). Kung marami ang sabay-sabay na user, gamitin ang **Option B (Apache/XAMPP/Laragon)**.
- Para mag-auto start: gamitin ang **Task Scheduler** ("At startup") o **NSSM** para gawing Windows service.
- ⚠️ Hindi dapat ito isara. Pang-maliit na office lang ito.

### Option B — Apache (XAMPP/Laragon) — **mas maayos, recommended**
1. I-point ang `DocumentRoot` sa `...\backend\public` (vhost o `httpd.conf`).
2. Naka-on ang `mod_rewrite` at `AllowOverride All` (kasama na ang `.htaccess` sa `backend/public`).
3. `php.ini`: `upload_max_filesize = 6M` at `post_max_size = 8M` (para sa screenshots na hanggang 5 MB). I-restart ang Apache.
4. Buksan: `http://192.168.1.50`

### Option B2 — Nginx (Linux)
Gamitin ang `deploy/nginx-lan.conf`. Ayusin ang path at PHP version, tapos `sudo nginx -t && sudo systemctl reload nginx`.
Permissions: `sudo chown -R www-data:www-data storage bootstrap/cache`

## 6. Firewall (kadalasan ito ang dahilan kung bakit "hindi ma-open")
Windows (PowerShell as Admin) — palitan ang port (80 para sa Apache, 8000 para sa artisan serve):
```powershell
netsh advfirewall firewall add rule name="SRF Portal" dir=in action=allow protocol=TCP localport=80 profile=private,domain
```
Linux (ufw): `sudo ufw allow from 192.168.1.0/24 to any port 80`

## 7. Test
- Sa server: `http://localhost` (o `:8000`) → lumalabas ang login page.
- Sa ibang PC: `http://192.168.1.50` → login. Subukan: mag-register, mag-file ng request na may screenshot, magpalitan ng chat.
- `http://192.168.1.50/up` → "ok" (health check).

## 8. Pag-update sa susunod
1. Palitan ang mga files → `cd frontend && npm run build:lan`
2. Kopyahin ang `backend/` sa server → `php artisan migrate --force` → `php artisan config:cache`
3. Mag-hard refresh ang mga browser (Ctrl+F5).

## Troubleshooting
| Problema | Dahilan / Ayos |
|---|---|
| Hindi ma-open sa ibang PC pero ok sa server | Firewall (Hakbang 6) o nakabind sa 127.0.0.1 — gamitin ang `--host=0.0.0.0` |
| JSON lang ang lumalabas (`"Web app not published yet"`) | Hindi pa na-run ang `npm run build:lan` |
| Blank page / 404 sa `/assets/...` | Wala ang `backend/public/assets`; i-run ulit ang build:lan |
| 404 sa Apache kapag nag-refresh sa ibang page | Walang `.htaccess` o hindi naka-on ang `mod_rewrite`/`AllowOverride All` |
| 500 error | `storage/` at `bootstrap/cache/` dapat writable; tingnan ang `storage/logs/laravel.log` |
| Hindi mag-upload ng screenshot | `upload_max_filesize`/`post_max_size` (Hakbang 5B) o `client_max_body_size` (nginx) |
| Network error / CORS | Dapat parehong IP at port ang nasa browser at sa `APP_URL`; i-run ulit ang `php artisan config:cache` pagkatapos baguhin ang `.env` |
| Nakalimutan ang password ng admin | IT Admin: Super Admin > Users > key icon (generate). Super Admin: sa server, `php artisan admin:reset-password USERNAME` — may lalabas na temporary password; i-login, tapos magpapalit agad |
| Iba ang font sa mga PC na walang internet | Google Fonts (Poppins) ang gamit; babalik sa default font offline. Gumagana pa rin ang lahat. |

## Seguridad (LAN)
- HTTP ito (hindi encrypted) — ok sa loob ng pinagkakatiwalaang network. Kung kailangan ng HTTPS, lagyan ng Nginx/Apache + certificate.
- `APP_DEBUG=false` sa production; gumamit ng hiwalay na MySQL user (hindi `root`); palitan agad ang default admin password.
- I-allow lang ang LAN/Private network sa firewall.
