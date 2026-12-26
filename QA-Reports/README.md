# Running the isolated QA suite

Use Windows PowerShell at the repository root with Node 26, Edge, and the project's existing backend and frontend dependencies. Only test files belong in this directory. The test runner uses the existing local Playwright installation if present. For a fresh checkout install the two QA-only development dependencies first.

```powershell
git branch --show-current
npm.cmd install --prefix QA-Reports --include=dev
npm.cmd run build --prefix client
```

Use mca-final-year. Leave the app's own .env untouched. If the temporary local MongoDB on 27018 is already running, skip this next command. Otherwise in another terminal from the root run

```powershell
node QA-Reports/start-mongo.cjs
```

The first start may download MongoDB. Stop that process with Ctrl+C when finished if you started it. Never substitute the usual server port or database. In the original terminal run

```powershell
node --test test/auth.test.js test/upload.test.js
node QA-Reports/run.mjs
node QA-Reports/report.mjs
Start-Process -FilePath .\QA-Reports\Automation_Report.html
```

Run the last two commands after a completed suite even when failures set exit code 1. Confirm the terminal printed the checks and failures totals before generating a report. A crash means partial execution only. Back up the current report directory before rerunning to retain historical results. Run one instance at a time.

The runner disables dotenv loading, pins a direct local connection with a random QA database, checks host, port, name, ping and empty collections, and serves the real index.js on a random loopback port. Only generated accounts are used. The storage adapter is stubbed and Edge routes are restricted to the isolated origin. The finalizer drops only the matching temporary database. No production login is needed.

The suite checkpoints execution.json after each check. Follow run.mjs in order for shared state. The regression CSV is the full automated suite with baseline results. Group IDs reflect this run. Review new failures before assigning a cause. Each screenshot name matches the case ID. API-only failures have structured observations instead of unrelated browser screenshots.
