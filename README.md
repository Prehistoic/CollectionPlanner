# CollectionPlanner

Desktop app (Tauri 2 + React) to plan a One Piece TCG collection in a binder.

- Home screen: pick a collection or create one (name, pockets per page, number of pages — fixed after creation).
- Planner: binder pages on the left (mouse wheel zooms, side buttons turn pages), search on the right.
- Search lists every print of a card, ungrouped (all artworks, EN / JP / CN / FR), once you type something. Drag cards into the binder, drag a binder card back onto the search panel (or right-click it) to remove it.
- Hover a card: name, set, rarity, language and the TCGplayer lowest listing price.
- Collections are saved automatically as JSON files in the app data folder.

Data: [OPTCG Records](https://optcgrecords.com) for cards and pictures, [optcgapi.com](https://optcgapi.com) for TCGplayer prices. Unofficial; One Piece Card Game is a Bandai trademark.

## Development

    npm ci
    npm run tauri dev      # desktop app (needs Rust and the Tauri Linux dependencies)
    npm run dev            # UI only, in a browser (prices unavailable: CORS)
    npm run lint && npm run typecheck && npm test

    npm run tauri build    # installers in src-tauri/target/release/bundle

Releases and git flow: [docs/git-flow-and-releases.md](docs/git-flow-and-releases.md).
