# CollectionPlanner

Desktop app (Tauri 2 + React) to plan a One Piece TCG collection in a binder.

- First screen: choose the game (One Piece Card Game for now; more can be added as modules in `src/games/`).
- Then pick a collection or create one (name, pockets per side, number of pages). Pages are double-sided, so 20 pages are 40 sides of pockets. The pockets per side are fixed after creation; the number of pages can be changed in the planner.
- Planner: binder on the left (open-book view, side buttons turn pages, click a card for its details), search on the right.
- Search lists every print of a card, ungrouped (all artworks, EN / JP / CN / FR), with set, type, rarity, art (standard / alt art / reprint) and colour filters; rarity + alt art finds, for example, only the alternate arts of rares. Nothing shows until you type or pick a filter. Drag cards into the binder; drag a binder card onto the search panel (or right-click it) to remove it.
- Hover a card: name, set, rarity, language and the TCGplayer lowest listing price.
- Export a collection to CSV. Collections are saved with the Save button (Ctrl+S) as JSON files in the app data folder.
- Prices exist for the English cards only: TCGplayer does not sell the Japanese or Chinese ones, so those show `N/A`.

Data: [OPTCG Records](https://optcgrecords.com) for cards and pictures, [optcgapi.com](https://optcgapi.com) for TCGplayer prices. Unofficial; One Piece Card Game is a Bandai trademark.

## Development

    npm ci
    npm run tauri dev      # desktop app (needs Rust and the Tauri Linux dependencies)
    npm run dev            # UI only, in a browser (prices unavailable: CORS)
    npm run lint && npm run typecheck && npm test

    npm run tauri build    # installers in src-tauri/target/release/bundle

Releases and git flow: [docs/git-flow-and-releases.md](docs/git-flow-and-releases.md).
