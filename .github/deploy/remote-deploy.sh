#!/usr/bin/env bash
#
# Runs on the Hostinger server over SSH. The GitHub Actions workflow pipes this
# file into `bash -s`; nothing here is ever written to the web root.
#
# Arguments: APP_PATH PUBLIC_PATH PHP_BIN ARCHIVE
#
# The production .env is created and edited by hand on the server. This script
# only reads it; it never creates, overwrites or deletes it.
set -euo pipefail

APP_PATH="${1:?APP_PATH is required}"
PUBLIC_PATH="${2:?PUBLIC_PATH is required}"
PHP_BIN="${3:-php}"
ARCHIVE="${4:?ARCHIVE is required}"
BACKUP_KEEP=5
STAGE="preflight"
MAINTENANCE_STARTED=0

on_exit() {
    local status=$?

    if [ "$status" -ne 0 ]; then
        echo "::error::Deploy failed during '${STAGE}'."

        if [ "$MAINTENANCE_STARTED" -eq 1 ]; then
            echo "The site is still in maintenance mode so visitors never see a half-updated app."
            echo "Fix the problem and re-run the workflow, or run: cd ${APP_PATH} && ${PHP_BIN} artisan up"
        elif [ "$STAGE" = "health check" ]; then
            echo "The new release is live; only the final health check did not pass."
        else
            echo "The live site was not touched."
        fi
    fi
}
trap on_exit EXIT

fail() {
    echo "::error::$1"
    exit 1
}

require_absolute_path() {
    case "$2" in
        /) fail "$1 must not be the filesystem root." ;;
        /*) ;;
        *) fail "$1 must be an absolute path (got '$2')." ;;
    esac

    if [ "$2" = "$HOME" ]; then
        fail "$1 must not be your home directory itself."
    fi
}

# Prints a value from the server .env, or nothing when the key is not set.
env_value() {
    { grep -E "^$1=" "${APP_PATH}/.env" || true; } | tail -n 1 | cut -d= -f2- \
        | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'\$//"
}

link_into_web_root() {
    local target="$1" link="$2"

    mkdir -p "$target"

    if [ -e "$link" ] && [ ! -L "$link" ]; then
        fail "${link} exists and is a real directory or file. Move it away so it can become a link to ${target}."
    fi

    ln -sfn "$target" "$link"
}

# Writes the deploy's own block into a .htaccess and leaves everything else in
# the file (for example Hostinger's "force HTTPS" rules) exactly as it was.
write_managed_htaccess() {
    local file="$1" tmp
    tmp="$(mktemp)"

    {
        if [ -f "$file" ]; then
            awk '
                /^# BEGIN jananews-deploy$/ { skip = 1 }
                !skip { lines[++count] = $0 }
                /^# END jananews-deploy$/ { skip = 0 }
                END {
                    while (count > 0 && lines[count] == "") { count-- }
                    for (i = 1; i <= count; i++) { print lines[i] }
                    if (count > 0) { print "" }
                }' "$file"
        fi

        cat <<'HTACCESS'
# BEGIN jananews-deploy
# Managed by the deploy workflow; do not edit between BEGIN and END.
# Every request is served from public/, so the app code, .env, vendor/ and
# storage/ in this folder can never be requested from the web.
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteRule (^|/)\.(?!well-known(/|$)) - [F,L]
    RewriteCond %{REQUEST_URI} !^/public/
    RewriteRule ^(.*)$ public/$1 [L]
</IfModule>
# END jananews-deploy
HTACCESS
    } > "$tmp"

    cat "$tmp" > "$file"
    rm -f "$tmp"
}

# ── Preflight: nothing is changed on the live site in this stage ────────────
require_absolute_path "SSH_APP_PATH" "$APP_PATH"
require_absolute_path "SSH_PUBLIC_PATH" "$PUBLIC_PATH"

# Create missing folders on the first run. Only one level each, so a typo in a
# secret cannot build a whole stray folder tree.
create_one_level() {
    local name="$1" path="$2"

    if [ ! -d "$path" ]; then
        [ -d "$(dirname "$path")" ] || fail "The parent of ${name} ($(dirname "$path")) does not exist, so ${path} was not created. Check the secret for typos."
        mkdir "$path"
        echo "Created ${path}"
    fi
}

create_one_level "SSH_APP_PATH" "$APP_PATH"
create_one_level "SSH_PUBLIC_PATH" "$PUBLIC_PATH"

# Three layouts are supported:
#   separate  the app is outside the web root (the web root gets a copy of public/)
#   nested    the app is a sub-folder of the web root (it is blocked from the web)
#   same      the app IS the web root (a rewrite block sends every request to public/)
APP_REAL="$(realpath "$APP_PATH")"
WEB_REAL="$(realpath "$PUBLIC_PATH")"
APP_IS_WEB_ROOT=0
APP_INSIDE_WEB_ROOT=0
APP_REL=""

if [ "$APP_REAL" = "$WEB_REAL" ]; then
    APP_IS_WEB_ROOT=1
    write_managed_htaccess "${WEB_REAL}/.htaccess"
else
    case "${APP_REAL}/" in
        "${WEB_REAL}"/*)
            APP_INSIDE_WEB_ROOT=1
            APP_REL="${APP_REAL#"${WEB_REAL}"/}"
            [[ "$APP_REL" =~ ^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$ ]] \
                || fail "The app folder name '${APP_REL}' may only contain letters, digits, '.', '_' and '-'."

            cat > "${APP_PATH}/.htaccess" <<'HTACCESS'
# Managed by the deploy workflow: nothing in this folder may be served to visitors.
<IfModule mod_authz_core.c>
    Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
    Order allow,deny
    Deny from all
</IfModule>
HTACCESS
            ;;
    esac
fi

# Where the media/ and storage/ links live.
if [ "$APP_IS_WEB_ROOT" -eq 1 ]; then
    LINK_ROOT="${APP_REAL}/public"
else
    LINK_ROOT="$WEB_REAL"
fi

# The block file above is in place before the .env is required, so uploading
# the .env never exposes it.
[ -f "$ARCHIVE" ] || fail "Uploaded archive ${ARCHIVE} was not found."
gzip -t "$ARCHIVE" || fail "The uploaded archive is corrupt."

[ -f "${APP_PATH}/.env" ] || fail "The production .env is missing. Upload your .env file to ${APP_PATH}/.env (this workflow never creates it), then re-run the workflow from the Actions tab."

for web_root_link in media storage; do
    if [ -e "${LINK_ROOT}/${web_root_link}" ] && [ ! -L "${LINK_ROOT}/${web_root_link}" ]; then
        fail "${LINK_ROOT}/${web_root_link} is a real folder or file. Move it away: the deploy turns it into a link to the app's storage."
    fi
done

[ -n "$(env_value APP_KEY)" ] || fail "APP_KEY is empty in the server .env."
[ "$(env_value APP_ENV)" = "production" ] || fail "APP_ENV must be 'production' in the server .env."
[ "$(env_value APP_DEBUG)" = "false" ] || fail "APP_DEBUG must be 'false' in the server .env."

case "$(env_value APP_URL)" in
    https://*) ;;
    *) echo "::warning::APP_URL is not https:// in the server .env." ;;
esac

[ "$(env_value SESSION_SECURE_COOKIE)" = "true" ] || echo "::warning::SESSION_SECURE_COOKIE is not 'true' in the server .env."

case "$(env_value MAIL_MAILER)" in
    log|array|"") echo "::warning::MAIL_MAILER is '$(env_value MAIL_MAILER)': reader verification and password-reset emails will not be delivered." ;;
esac

"$PHP_BIN" -r 'exit(PHP_VERSION_ID >= 80300 ? 0 : 1);' \
    || fail "PHP 8.3 or newer is required, but '${PHP_BIN}' is $("$PHP_BIN" -r 'echo PHP_VERSION;'). Set the SSH_PHP_BIN secret to the PHP 8.3 binary."

"$PHP_BIN" <<'PHP' || fail "The server PHP is missing something this app needs (see above)."
<?php
// Required: the extensions Laravel's packages demand (composer check-platform-reqs)
// plus what this app uses directly: MySQL, GD with WebP for image variants.
$required = [
    'pdo_mysql', 'mbstring', 'gd', 'fileinfo', 'openssl',
    'ctype', 'dom', 'filter', 'iconv', 'json', 'libxml', 'session', 'tokenizer',
];
// Optional: the app still runs without these, with a reduced feature.
$optional = [
    'zip' => 'the CMS backup download will not work',
    'curl' => 'outgoing HTTP requests fall back to PHP streams',
    'intl' => 'nothing in the app depends on it today',
];

$missing = [];
foreach ($required as $extension) {
    if (! extension_loaded($extension)) {
        $missing[] = "PHP extension {$extension}";
    }
}
if (extension_loaded('gd') && ! function_exists('imagewebp')) {
    $missing[] = 'GD with WebP support (imagewebp)';
}
foreach ($optional as $extension => $effect) {
    if (! extension_loaded($extension)) {
        echo "::warning::Optional PHP extension {$extension} is not installed: {$effect}.\n";
    }
}
foreach ($missing as $item) {
    fwrite(STDERR, "Missing: {$item}\n");
}
exit($missing === [] ? 0 : 1);
PHP

command -v mysqldump >/dev/null 2>&1 || fail "mysqldump is not available on the server, so the pre-deploy database backup cannot run."

# ── Backup the database while the site is still serving traffic ─────────────
STAGE="database backup"
BACKUP_DIR="${HOME}/jananews-backups"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
BACKUP_FILE="${BACKUP_DIR}/pre-deploy-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"

MYSQL_PWD="$(env_value DB_PASSWORD)" mysqldump \
    --single-transaction --no-tablespaces \
    -h "$(env_value DB_HOST)" -P "$(env_value DB_PORT)" \
    -u "$(env_value DB_USERNAME)" "$(env_value DB_DATABASE)" \
    | gzip > "$BACKUP_FILE"
chmod 600 "$BACKUP_FILE"
echo "Database backup written to ${BACKUP_FILE}"

# Keep only the newest backups.
ls -1t "${BACKUP_DIR}"/pre-deploy-*.sql.gz 2>/dev/null | tail -n +"$((BACKUP_KEEP + 1))" | xargs -r rm -f --

# ── Maintenance mode: from here the live site is being changed ──────────────
STAGE="maintenance mode"
cd "$APP_PATH"

if [ -f artisan ]; then
    "$PHP_BIN" artisan down --retry=60 --refresh=15 || true
fi
MAINTENANCE_STARTED=1

# ── Replace the code. Server-owned data (.env, storage/, uploads) is kept ───
STAGE="extracting the release"
for owned_dir in app config database lang resources routes vendor public/build; do
    rm -rf "${APP_PATH:?}/${owned_dir}"
done
rm -f bootstrap/cache/*.php

tar xzf "$ARCHIVE" -C "$APP_PATH"
rm -f "$ARCHIVE"

mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache/data \
    storage/logs storage/app/media storage/app/private storage/app/public bootstrap/cache
chmod -R ug+rwX storage bootstrap/cache

# ── Web root ────────────────────────────────────────────────────────────────
STAGE="web root"
APP_PUBLIC="$(realpath "${APP_PATH}/public")"
WEB_ROOT="$(realpath "$PUBLIC_PATH")"

if [ "$APP_IS_WEB_ROOT" -eq 0 ] && [ "$APP_PUBLIC" != "$WEB_ROOT" ]; then
    rm -rf "${WEB_ROOT:?}/build"
    cp -rT "${APP_PATH}/public" "$WEB_ROOT"

    if [ ! -f "${WEB_ROOT}/../vendor/autoload.php" ]; then
        # The web root is not next to the app: point index.php at it explicitly.
        sed -i "s#__DIR__\.'/\.\./#'${APP_PATH}/#g" "${WEB_ROOT}/index.php"
    fi
fi

if [ "$APP_INSIDE_WEB_ROOT" -eq 1 ]; then
    guard="RewriteRule ^${APP_REL}(/|\$) - [F,L]"
    awk -v rule="    ${guard}" '
        { print }
        !done && /RewriteEngine On/ {
            print "    # Added by the deploy: the app folder is never served to visitors."
            print rule
            done = 1
        }' "${WEB_ROOT}/.htaccess" > "${WEB_ROOT}/.htaccess.tmp"
    mv "${WEB_ROOT}/.htaccess.tmp" "${WEB_ROOT}/.htaccess"
    grep -qF -- "$guard" "${WEB_ROOT}/.htaccess" || fail "Could not add the app-folder protection to ${WEB_ROOT}/.htaccess."
fi

MEDIA_ROOT="$(env_value MEDIA_STORAGE_PATH)"
MEDIA_ROOT="${MEDIA_ROOT:-${APP_PATH}/storage/app/media}"
link_into_web_root "$MEDIA_ROOT" "${LINK_ROOT}/media"
link_into_web_root "${APP_PATH}/storage/app/public" "${LINK_ROOT}/storage"

# ── Framework: migrate, then rebuild every cache against the server .env ────
# Cached config/route files were deleted when the release was extracted, so
# migrating first is safe (and works on a first deploy into an empty database).
STAGE="database migration"
"$PHP_BIN" artisan package:discover --ansi
"$PHP_BIN" artisan migrate --force --ansi

STAGE="caching configuration"
"$PHP_BIN" artisan optimize:clear --ansi
"$PHP_BIN" artisan config:cache --ansi
"$PHP_BIN" artisan route:cache --ansi
"$PHP_BIN" artisan view:cache --ansi
"$PHP_BIN" artisan event:cache --ansi
"$PHP_BIN" artisan queue:restart --ansi

# ── Prove the protection works, from the server, before visitors arrive ─────
APP_URL="$(env_value APP_URL)"

http_status() {
    curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$1" || true
}

# Whatever the layout, the domain must really be served from SSH_PUBLIC_PATH and
# the app's private files must not be downloadable. This also catches a wrong
# SSH_PUBLIC_PATH (for example public_html/public when Hostinger serves public_html).
STAGE="checking the site is served from the right folder"

routing="$(http_status "${APP_URL%/}/favicon.ico")"

if [ "$routing" = "000" ]; then
    echo "::warning::Could not reach ${APP_URL} from the server, so the protection of the app files is unverified. Open ${APP_URL%/}/.env in a browser: it must NOT show the file."
else
    if [ "$routing" != "200" ]; then
        if [ "$APP_IS_WEB_ROOT" -eq 1 ]; then
            fail "Requests are not being routed into public/ (${APP_URL%/}/favicon.ico gave HTTP ${routing}). Check that .htaccess files are honoured for this site. The site stays in maintenance mode."
        fi

        if [ "$(http_status "${APP_URL%/}/.env")" = "200" ]; then
            echo "::error::URGENT: ${APP_URL%/}/.env is downloadable right now. Move or protect it, then fix SSH_PUBLIC_PATH."
        fi

        fail "${APP_URL%/}/favicon.ico gave HTTP ${routing}, so ${APP_URL} is not served from SSH_PUBLIC_PATH (${PUBLIC_PATH}). Check that SSH_PUBLIC_PATH is the folder Hostinger serves for this domain. The site stays in maintenance mode."
    fi

    private_paths=".env composer.json artisan vendor/composer/installed.json"
    if [ "$APP_INSIDE_WEB_ROOT" -eq 1 ]; then
        private_paths="${private_paths} ${APP_REL}/.env ${APP_REL}/composer.json ${APP_REL}/artisan"
    fi

    for private_file in $private_paths; do
        status="$(http_status "${APP_URL%/}/${private_file}")"

        if [ "$status" = "200" ]; then
            fail "${APP_URL%/}/${private_file} is publicly readable (HTTP 200). The site stays in maintenance mode until the app files are blocked."
        fi
    done
fi

STAGE="checking uploaded images are served"
probe_name="deploy-probe-${RANDOM}.txt"
printf 'ok\n' > "${MEDIA_ROOT}/${probe_name}"
probe_status="$(http_status "${APP_URL%/}/media/${probe_name}")"
rm -f "${MEDIA_ROOT}/${probe_name}"
if [ "$probe_status" != "200" ] && [ "$probe_status" != "000" ]; then
    echo "::warning::Uploaded files are not being served at ${APP_URL%/}/media/ (HTTP ${probe_status}); article images may not appear."
fi

STAGE="going live"
"$PHP_BIN" artisan up --ansi
MAINTENANCE_STARTED=0

# ── Health check: the app is live now, so this only reports ─────────────────
STAGE="health check"
for attempt in 1 2 3 4 5; do
    if curl -fsS --max-time 20 -o /dev/null "${APP_URL%/}/up"; then
        echo "Health check passed: ${APP_URL%/}/up"
        echo "Deployment complete."
        exit 0
    fi

    echo "Health check attempt ${attempt} failed; retrying..."
    sleep 5
done

fail "The site was deployed and is live, but ${APP_URL%/}/up did not answer. Open the site and check storage/logs/laravel.log on the server."
