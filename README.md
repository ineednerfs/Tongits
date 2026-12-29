# Tongits for Android

- `game/` is the game. `android/` is the app around it.
- To release an update: change the game, raise `GAME_VERSION` and write `GAME_NOTES` in `game/version.js`, then push to `main`. GitHub builds the APK and the update, and players are offered it the next time they open the app. Separate notes with ` | ` for new lines.
- The repository must be public, so phones can download updates from its Releases page.
- One-time setup: Settings > Secrets and variables > Actions > New repository secret. Name `KEY_PASSWORD`, value from `signing-password.txt`.
- Keep `android/signing.p12` and the password safe. Without them, no update can be made for phones that already have the app. Never put the password in the repository.
- Raise `shell` in `android/app/src/main/res/values/values.xml` only when the app itself changes. Players are then sent to the new APK.
