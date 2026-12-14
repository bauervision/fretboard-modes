# Fretboard Modes — Agent Instructions

Read the current `C:\Bauer\Bauervision-Standards\AGENTS.md`, and follow its standards.

## Local Application Profile

- **Application**: Fretboard Modes (`fretboard-modes`)
- **Repository**: `bauervision/fretboard-modes`
- **Routine development branch**: `dev` (leave merges from `dev` into `main` to the operator)
- **Package manager**: `pnpm` (pinned in `package.json`)
- **Required verification gate before pushing**: `pnpm verify` (`eslint` -> `tsc --noEmit` -> `prettier --check` -> production `build`)
- **Local port block** (authoritative source: `C:\Bauer\Bauervision-Standards\applications.json`):
  - Block: `5300–5307`
  - Dev server (`pnpm dev`): `http://127.0.0.1:5301` (strict port)
  - Agent test server (`pnpm dev:test` / `pnpm preview`): `http://127.0.0.1:5302` (strict port)
  - Offsets `+3..+7` (`5303–5307`) reserved for future local Firebase emulators if needed
- **Hosting target**: Firebase Hosting site `fretboard-modes` on project `bauervision-website` serving `dist` (`firebase.json`, `.firebaserc`). Keep deployments behind explicit operator authorization.
