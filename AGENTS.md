# R32 project instructions

## Project identity

- Application: R32 Player Stats / chatGPT_R32.
- Canonical repository: https://github.com/adamonine-stack/No.32Player_stats
- Default branch: main.
- Existing production hosting: GitHub Pages. Successful `pages build and deployment` runs were verified on 2026-11-17.
- Use this existing repository and hosting for future ChatGPT Work tasks. Do not create a replacement site or migrate hosting unless the user requests it.

## User decisions

- Retain past agreed requirements and apply them to later changes.
- Across mobile and PC views, keep healthy cloud-connection badges hidden. Show offline, pending, syncing, and sync-error statuses when needed; keep analysis alerts in its title flow.
- Keep the mobile bottom navigation fixed at the viewport bottom; do not reposition it during touch scrolling or overscroll.
- Preserve the existing application design, data, and behavior outside the requested scope.
- The user has authorized completing requested application changes through testing and production publication without asking again for routine publication confirmation. Platform permissions still apply.
- On 2026-11-17 the user stated the tournament registration change had already been published in Chat. Do not reimplement that change based only on an older request; inspect the latest main first.

- Team letter ranks are based on the highest confirmed prefectural placement in the current season only, including prefectural newcomer championships. Earlier season ranks are shown separately as reference; teams with no confirmed current-season rank are unranked and sort below E. Do not carry a previous rank into a different season or into a current game. Keep the existing Team Power tournament weights and historical bonus unchanged.

- In opponent-team tournament search and individual opponent achievement displays, include only JBA or affiliated association/federation and official school-athletics competitions. Preserve non-official tournaments and game records for registration/editing; exclude exchanges/invitations and events with unconfirmed organizer status from these achievement views. Keep the existing Team Power/rank policies independent.

- Browse the official tournament list by competition family (JWC, CBG, club championships, summer school championships/All-Japan, rookies, spring, school championships, winter, other official events), then by actual competition level (national, regional, prefectural, district). Preserve event identities, year/region/gender and keyword choice; keep unknown scope explicit and avoid inferring an undocumented qualifier relationship. This taxonomy is display-only.

## Work workflow

1. Open this repository and inspect the latest main and any existing changes before editing. An empty Work workspace is not evidence that the GitHub repository is unavailable.
2. Use the connected GitHub integration to read repository metadata and files and to verify access. If local Git is unavailable, supported GitHub file and commit tools can be used. Do not ask the user to resend the repository URL when this identity is available.
3. Read applicable nested instructions and relevant source and tests before making focused changes. Preserve concurrent user changes.
4. Run checks appropriate to the change. The repository's full test command is `npm test` after installing locked dependencies where needed. For tournament/game registration, the existing CI uses `node --check js/app.js` and `node --test tests/game-registration.test.mjs tests/tournament-registration.test.mjs`. Do not assume an old test failure count remains current.
5. Publish requested application changes using the repository's existing main/GitHub Pages process. Inspect current deployment configuration and recent successful runs rather than inventing a new workflow. The tournament registration checks workflow is validation, not the Pages deployment workflow.
6. Verify the Pages deployment for the exact changed commit succeeds; a successful source commit alone does not verify publication. Report the production URL from verified repository/deployment information, along with any material verification limit.
7. If permissions or available tools block an operation, explain the specific failed operation and continue safe, useful work. Do not claim a connection, publication, persistent Work UI setting, or permission change that was not actually performed.

## Data handling

- For routine official tournament-result imports, prefer a one-time idempotent migration using the application's existing authenticated session on normal startup, with server-side verification and a receipt. Do not require an extra login or import-button operation when an existing session can do the work. Never weaken Firestore authentication rules. Avoid adding permanent settings buttons for one-time imports.
- App source publication and live Firestore data updates are separate operations. Repository access does not establish Firestore access.
- Keep credentials and personal data out of this public repository.
