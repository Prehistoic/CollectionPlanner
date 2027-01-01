# Git flow and releases

Same flow as AlmanaTCG.

| Branch              | Role                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------- |
| `main`              | Only receives merges from `release/*`. A release is published when that merge lands.  |
| `release/<version>` | The next release; its name carries the version. Feature branches merge into it by PR. |
| `feature/<topic>`   | Work for one concern, started from the next `release/<version>` branch.               |

Never commit directly to `main` or a `release/*` branch. Commits follow Conventional Commits.

## Preparing a release

1. Merge the feature pull requests into `release/<version>`.
2. The last commit bumps the version in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `Cargo.lock`, and moves the `Unreleased` changelog entries under `## <version> - <date>`.
3. Open a pull request from `release/<version>` into `main`. CI checks that the manifests agree and match the branch name (`scripts/check-version.mjs`).
4. Merging to `main` builds the installers and publishes the GitHub release `v<version>`: Windows NSIS installer, Linux AppImage / `.deb` / `.rpm`, their `.sig` files and `latest.json`.

## Updater signing key

Installed apps check `latest.json` of the latest release and only install bundles signed with the key matching `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`.

- Create a key pair with `npm run tauri signer generate -- -w ~/.tauri/collectionplanner.key`.
- Put the public key in `tauri.conf.json`.
- Store the private key and its password as the repository secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Never commit them. If the private key is lost, installed apps can no longer update themselves.

The installers are not code-signed, so Windows SmartScreen may warn on first run.
