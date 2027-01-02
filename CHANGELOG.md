# Changelog

## 0.1.2 - 2027-01-02

- Fixed the tooltip staying on screen after removing a card with a right-click.
- Move a whole page (front and back, with their cards and names) in the page chooser: the ◀ ▶ arrows of a page, or drag its handle onto another page. The pages in between shift by one. Not available while a card is being moved.
- Each side of a page (front and back) can be given a name: click the page badge under the binder to open the page chooser, then the pencil of a side. The name replaces "Page 1 · front" in the chooser and in the move banner, and is saved with the collection.
- Fixed the Save button becoming active after a change that changes nothing (leaving a page name empty, dropping a card on the pocket it is already in…). Saving while editing no longer marks the newer edits as saved.
- A page is a single page again, no longer a front and a back: the number of pages is even (two per leaf, as in a real binder). The binder still opens on the first page alone on the right and ends on the last page alone on the left, and the pages count as single pages (`Pages 2–3 / 20`). The + and − buttons add or remove two pages, and the CSV has no Side column any more. Your collections are converted when they are opened: a 20-page binder becomes 40 pages, with every card in place.
- Pages can be named: click the page badge under the binder to open the page chooser, then the pencil of a page. The name replaces "Page 1" in the chooser and in the move banner, and is saved with the collection.
- Move a page (with its cards and name) in the page chooser: the ◀ ▶ arrows of a page, or drag its handle onto another page. The pages in between shift by one. Not available while a card is being moved.
- Closing the page chooser after "Move" without choosing a page gives up the move.
- Card information shows the card number in its set (for example `OP01-077`) when hovering and in the details, instead of the set with a dash; the set filter also lists sets without the dash (`OP01`).
- In the card details, the button is now just "Move" and sits at the bottom of the information column.
- Collections can be renamed from the collections screen (Rename on the tile).
- The collection tiles are simpler: cards, pages and pockets on one line, and the estimated value below it in the accent colour.
- Fixed several cards appearing in the drag while only one is moved: the interface is no longer selectable (text fields and messages still are), and a selection spanning several cards was being dragged as a whole.
- Fixed cards being lost when several are dropped in quick succession: each change now applies to the latest state of the collection.
- The search only keeps the rows of cards near the view in the page (it used to keep every card scrolled past), so a long session stays light and dragging stays reliable.
- Click a card of the search results to see its details, as in the binder (without the Move button, since it is not in the binder yet).
- Move a card to another pocket: "Move" in the card details opens a map of all the pages (with how full each is); choose one, then click the pocket. A card in the target pocket is swapped. Escape or Cancel gives up.
- Dropping a card from the search on a pocket that already holds another card asks for confirmation before replacing it.
- The browser's right-click menu (Reload, Back, Inspect…) is hidden in the desktop app, except in text fields. Right-clicking a card in the binder still removes it.
- The window no longer opens as a white rectangle that then grows: it starts hidden and maximized, with the dark background, and is shown once the app is painted.

## 0.1.1 - 2027-01-01

- Leaving a collection with unsaved changes now asks to Cancel or Discard changes, as in AlmanaTCG.
- About dialog in the top bar of the games screen: version, repository and a button to check for updates (replaces the link at the bottom of the screen).
- Faster: hovering a card no longer re-renders the search results, and the catalogue and collections load faster.
- The card download retries network errors and stops cleanly after a failure.
- DON!! cards (standard, promo, alternate; EN, JP and CN) can be searched and placed in the binder, with a new DON type filter. The card data is downloaded again once.

## 0.1.0 - 2027-01-01

- First desktop version.
- The collections of a game use the same tile layout as the game selection screen.
- Game selection screen (One Piece Card Game for now).
- Collections: create several binders (pockets per side chosen at creation, number of pages editable later). Pages are double-sided: 20 pages are 40 sides of pockets.
- Binder shown like an open book: it opens on the front of the first page alone on the right, then each spread shows the back of a page next to the front of the next one, and it ends on the back of the last page alone on the left. A grey placeholder stands for the inside of the covers. The binder fits the window.
- Save your collection with the Save button (or Ctrl+S); leaving with unsaved changes asks for confirmation.
- The open page sides and the page count are shown at the bottom of the binder; the number of pages is changed with the − and + buttons.
- Search: every print of a card (all artworks; EN, JP, CN and FR), with set, type, rarity, art (standard, alternate art, reprint) and colour filters. Nothing is listed until you type or pick a filter.
- Click a card in the binder for a larger picture and its details (closed by the × button, Escape or a click outside).
- Hover a card: name, set, rarity, language and the TCGplayer lowest listing price (English cards only: TCGplayer does not sell the Japanese or Chinese ones).
- Export a collection to CSV (with the page, side, row and column of each card).
- Dialogs (delete, unsaved changes with Save / Don't save / Cancel, new collection, card details) share one themed look.
- Automatic update check at startup and a "Check for updates" link on the games screen (Windows installer and Linux AppImage).
- Custom window bar with minimize, maximize and close.
