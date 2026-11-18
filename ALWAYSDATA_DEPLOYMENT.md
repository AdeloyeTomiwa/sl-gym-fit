# Alwaysdata deployment

This deployment uses one same-origin Python WSGI site. Flask serves `/api/v1/*`
and the compiled React application, including client-side deep links. This keeps
secure authentication cookies and CSRF protection on one HTTPS origin.

## Account and address

- Account: `slgymfit`
- Intended address: `https://slgymfit.alwaysdata.net`
- Remote project directory: `/home/slgymfit/sl_gym`
- WSGI application: `/home/slgymfit/sl_gym/backend/alwaysdata_wsgi.py`
- Working directory: `/home/slgymfit/sl_gym/backend`
- Virtualenv: `/home/slgymfit/.venvs/sl_gym`

## Prepare the release

From the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-alwaysdata.ps1
```

This builds React with the Alwaysdata canonical URL and creates
`.deploy/alwaysdata/sl-gym-alwaysdata.tar.gz`. The archive excludes `.env`
files, virtual environments, Node dependencies, caches, logs and uploaded
member profile images.

## Alwaysdata resources

In the administration panel:

1. Under **Databases > MySQL**, create a production database and a dedicated
   user. Copy the exact database name, username and host shown by Alwaysdata.
2. Under **Remote access > SSH/SFTP**, add the dedicated deployment public key
   and verify the server fingerprint before the first SSH connection.
3. Under **Web > Sites**, configure the `slgymfit.alwaysdata.net` address as
   **Python WSGI** using the application path, working directory and virtualenv
   above. Enable HTTPS and redirect HTTP to HTTPS.
4. Select Python 3.13, matching the deployed virtual environment. A WSGI site's
   Python version and its virtual environment must use the same minor version.

The site environment must contain real deployment values. Never paste them in
source code or commit them:

```text
APP_ENV=production
SECRET_KEY=<unique random value of at least 32 characters>
JWT_SECRET_KEY=<different random value of at least 32 characters>
DATABASE_URL=mysql+pymysql://<url-encoded-user>:<url-encoded-password>@<alwaysdata-mysql-host>/<database>
JWT_COOKIE_SECURE=true
SECURITY_STRICT_MODE=true
TRUST_PROXY_HEADERS=true
READINESS_REQUIRE_REDIS=false
PROFILE_IMAGE_UPLOAD_DIR=/home/slgymfit/data/profile-images
PAYSTACK_ALLOW_MOCK=false
PAYSTACK_MODE=test
PAYSTACK_SECRET_KEY=<Paystack test secret>
PAYSTACK_PUBLIC_KEY=<Paystack test public key>
PAYSTACK_WEBHOOK_SECRET=<Paystack webhook secret>
PAYSTACK_CALLBACK_URL=https://slgymfit.alwaysdata.net/payment/verify
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=<SMTP account>
SMTP_PASSWORD=<SMTP app password>
SMTP_SENDER=<verified sender>
SECURITY_ALERT_EMAIL=adeloyeoluwatomiwa@gmail.com
```

Alwaysdata custom Services are required for a hosted Redis process and are
available on paid plans. The initial deployment sets Redis as optional; MySQL
remains authoritative, and authentication throttling is stored in MySQL. Queue
workers and scheduled background jobs remain unavailable until an authenticated
Redis service and worker are configured.

## Upload and install

After SSH key access and fingerprint verification:

```sh
scp .deploy/alwaysdata/sl-gym-alwaysdata.tar.gz \
  slgymfit@ssh-slgymfit.alwaysdata.net:~/
ssh slgymfit@ssh-slgymfit.alwaysdata.net
tar -xzf ~/sl-gym-alwaysdata.tar.gz -C ~
python -m venv ~/.venvs/sl_gym
~/.venvs/sl_gym/bin/python -m pip install --upgrade pip
~/.venvs/sl_gym/bin/python -m pip install -r ~/sl_gym/backend/requirements-production.txt
mkdir -p ~/data/profile-images
```

Run the schema migration from the backend working directory after the site
environment is configured:

```sh
cd ~/sl_gym/backend
~/.venvs/sl_gym/bin/python -m flask --app alwaysdata_wsgi:app db upgrade --directory migrations
```

Do not seed development accounts or copy the local database into production
without an explicit data decision. Use a clean production database by default.

## Acceptance

Verify the public home page, `/api/v1/health`, `/api/v1/ready`, registration,
login/logout, member/admin authorization and profile uploads. Then configure the
Paystack dashboard webhook as
`https://slgymfit.alwaysdata.net/api/v1/webhooks/paystack` and complete one
low-value test-mode payment before enabling real member use.

Alwaysdata references:

- <https://help.alwaysdata.com/en/docs/web-hosting/languages/python/configuration/>
- <https://help.alwaysdata.com/en/docs/web-hosting/sites/add-a-site/>
- <https://help.alwaysdata.com/en/docs/web-hosting/remote-access/ssh/>
