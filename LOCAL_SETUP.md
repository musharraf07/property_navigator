# Running PropertyNavigator locally

Use PowerShell in the repository root on `mca-final-year`. Check with `git status --short --branch`.
Keep actual credentials in the ignored files only. The example files are safe templates.
On a new clone install with `npm.cmd ci` and `npm.cmd ci --prefix client`.
Copy missing templates to their corresponding .env paths without overwriting existing files.
Set a unique random backend JWT_SECRET of at least 32 characters. This laptop already has one.

## Database

Use an isolated database for testing. Check the active MONGO target before writing.
The local server can be configured to use the live database. If it is, login and logout
also change session information there. Keep a separate local JWT secret.

- Temporary MongoDB on this laptop uses the example URI. In a separate terminal run
  `node .local/start-mongo.cjs` before starting Express. This helper and its tools are
  local only. Stopping that process discards its data. Clear the site's browser storage
  or sign out when switching databases.
- For persistent Atlas development, create a dedicated user with readWrite only on
  `property_navigator_dev`. Allow your current IP. Use the Atlas Drivers connection
  string in the root MONGO variable, including /property_navigator_dev before the
  query string. Percent-encode special characters in the username and password.
  See [Atlas connection instructions](https://www.mongodb.com/docs/atlas/connect-to-cluster/).

## Cloudinary

Use a free development product environment. From the
[Cloudinary credentials page](https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials)
copy the cloud name, API key and API secret into the three CLOUDINARY_ fields
in the root .env. Never add them to client/.env. No unsigned preset is needed.
Missing credentials leave email login and search usable. Image uploads will return
a configuration message.

## Authentication

- Existing password accounts can sign in as before. New or changed passwords must have
  at least 12 characters and fit in 72 UTF-8 bytes. Use a unique password.
- Sign in again after switching from the old build. Each JWT expires in eight hours.
  The HTTP-only cookie is marked Secure on Render and in production. The server checks
  the active session and the current role in MongoDB on protected requests. The most
  recent ten sessions per user are retained. Signing out revokes the current session.
  Email/password changes require reauthentication and revoke all previous sessions.
- Authentication uses email and password. No client environment keys are required.
- Failed login and sensitive account requests are limited per IP in memory. Review proxy
  configuration and shared rate-limit storage before scaling to multiple instances.
- Run `node --test test/auth.test.js test/upload.test.js` without production credentials.
  These tests simulate Cloudinary. They do not verify live provider access.

## Start and verify

1. Run `npm.cmd run dev` in the root. Expect MongoDB connected and port 3000.
2. In another root terminal run `npm.cmd run dev --prefix client`. Open http://localhost:5173.
3. Restart Express after editing root .env and restart Vite after editing client/.env.
4. On an isolated development database, register a test account. Create a listing with a JPEG, PNG or WebP of at most
   2 MB. Click Upload and save. Reopen the listing and check the image, then edit it.
   A listing may contain one to six images. Click the profile picture to upload an
   avatar, click Update, then reload. Use only non-sensitive test images.
5. Run `node --test test/upload.test.js` to test upload handling with Cloudinary's
   HTTPS response simulated. Run `npm.cmd run build --prefix client` for the frontend build.

The fallback image changes only what the browser displays. It does not recover,
delete or migrate old Firebase files. Uploading creates a Cloudinary asset immediately.
Removing a preview or abandoning a form does not delete that asset.
