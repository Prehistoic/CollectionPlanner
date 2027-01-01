# Updates and installation

Releases are on the [releases page](https://github.com/Prehistoic/CollectionPlanner/releases): the Windows NSIS installer, the Linux AppImage, `.deb` and `.rpm`, the `.sig` signatures and `latest.json` (the update manifest).

Only the Windows installer and the Linux AppImage update themselves (see `PLATFORMS` in `scripts/update-manifest.mjs`). The `.deb` and `.rpm` are updated by downloading the new release.

## In the app

- On startup the app reads `https://github.com/Prehistoic/CollectionPlanner/releases/latest/download/latest.json` (`src/ui/updates.ts`). Being offline is only logged.
- The top bar of the Games screen has an About dialog (same as AlmanaTCG's) with the version, the repository link and a "Check for updates" button.
- If a newer version exists a dialog offers it; "Install and restart" downloads, installs and relaunches. A failure is shown and changes nothing.
- The updater refuses any bundle not signed with the private key matching `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`.
- Collections live in the app data folder (`~/.local/share/com.prehistoic.collectionplanner/` on Linux), outside the install directory, so an update never overwrites them.

## Signing keys

Create the pair with `npm run tauri signer generate`. The public key is committed; the private key and its password live only in the repository secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. If the private key is lost, installed apps cannot update automatically.

## Versioning

See [Git flow and releases](git-flow-and-releases.md): the version is set on `release/<version>` and `scripts/check-version.mjs` keeps `package.json`, `Cargo.toml`, `tauri.conf.json` and the changelog in step.
