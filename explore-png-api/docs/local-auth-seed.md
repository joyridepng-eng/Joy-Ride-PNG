# Local authentication seed

The local seed creates or resets one test Rider, Driver, and Admin. It refuses to run unless `NODE_ENV=development`, `JOYRIDE_ALLOW_LOCAL_SEED=1`, and `DATABASE_URL` points to a loopback PostgreSQL host (`localhost`, `127.0.0.1`, or `::1`). Do not use a production URL, tunnel, or production data.

From `explore-png-api`, configure `.env` with a local PostgreSQL `DATABASE_URL`, apply migrations, then run in PowerShell:

```powershell
$env:NODE_ENV = 'development'
$env:JOYRIDE_ALLOW_LOCAL_SEED = '1'
node -e "require('dotenv').config(); let host; try { host = new URL(process.env.DATABASE_URL).hostname.replace(/^\[|\]$/g, '').toLowerCase(); } catch { process.exit(1); } if (!['localhost', '127.0.0.1', '::1'].includes(host)) process.exit(1); console.log('Local database target confirmed.');"
if ($LASTEXITCODE -ne 0) { throw 'Refusing to migrate a non-local database.' }
npx prisma migrate deploy
npm run seed:local
```

The seed generates a fresh random password for each test account, hashes it with bcrypt before storage, and prints the login details once to the terminal. The test accounts are:

| Role | Login |
| --- | --- |
| Rider | `+67570000001` |
| Driver | `+67570000002` |
| Admin | `local.admin@example.test` (`SUPER_ADMIN`) |

Use the password printed for each account. Re-running the seed resets all three passwords and increments their token versions, invalidating prior sessions. The Rider and Driver phone values use PNG's `+675` country code followed by eight digits.

To verify through the API, start the API locally and submit the generated credentials to:

- `POST /rider-auth/login` with `{ "phone": "+67570000001", "password": "<generated Rider password>" }`
- `POST /driver-auth/login` with `{ "phone": "+67570000002", "password": "<generated Driver password>" }`
- `POST /admin-auth/login` with `{ "email": "local.admin@example.test", "password": "<generated Admin password>" }`

Each successful login returns an access token and the account profile. The seed does not provision OTP authentication or connect to a remote database.
