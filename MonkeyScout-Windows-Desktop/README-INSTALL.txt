MONKEY SCOUT DESKTOP — WINDOWS 10 & WINDOWS 11

WHAT THIS PACKAGE DOES
- Creates a desktop app that opens https://monkeyscout.cv in its own window.
- Uses the existing live website and backend. No database or backend migration is needed.
- If the network is unavailable, it shows a small offline screen with a retry button.
- Online-only features (login, document generation, database access, downloads and syncing)
  still require internet. This is not a full offline copy of the website.

IMPORTANT
This source ZIP is not itself the Windows installer. The included GitHub Actions workflow
builds the .exe installer and portable .exe on a Windows runner.

BUILD THE EXE ON YOUR WINDOWS 10/11 PC
1. Install Node.js LTS from https://nodejs.org/
2. Extract this ZIP to a folder.
3. Open that folder in File Explorer.
4. Click the address bar, type cmd, and press Enter.
5. Run:
      npm install
      npm run dist
6. Wait for the build to finish.
7. Open the dist folder.
   - Monkey Scout Setup 1.0.0.exe = normal installer
   - Monkey Scout 1.0.0.exe (portable) = runs without installation

INSTALL
1. Double-click Monkey Scout Setup 1.0.0.exe.
2. If Windows SmartScreen appears, only proceed if you trust the file and have verified
   that you built it from this source. Unsigned apps may show a warning.
3. Choose the install location and finish.
4. Open Monkey Scout from the Desktop shortcut or Start menu.

BUILD AUTOMATICALLY WITH GITHUB ACTIONS
1. Upload the extracted contents of this ZIP into a new folder/repository on GitHub.
2. Open the repository's Actions tab.
3. Select "Build Monkey Scout for Windows".
4. Run workflow.
5. Download the "Monkey-Scout-Windows-Installers" artifact when the run completes.
   It contains the installer and portable executable.

COMPATIBILITY
Built for 64-bit Windows 10 and Windows 11.
A 64-bit Windows system is required for these builds.

SECURITY
- Node integration is disabled in the website window.
- Context isolation and Chromium sandbox are enabled.
- External links open in the default browser.
- Only monkeyscout.cv and its subdomains are allowed inside the app window.

OFFLINE LIMITATION
This app does not store the entire Monkey Scout website offline. The offline screen is
available without a connection, but server features require the internet.
