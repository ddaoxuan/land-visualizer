# Wizualizator działki

A planner for a plot of land, drawn to scale. Set the plot's width and length, add elements and drag
them into place with a mouse or a finger. There are 22 kinds, each drawn as a plan symbol: buildings
(dom, garaż, altana, szopa, wiata, szklarnia), surfaces (taras, podjazd, ścieżka, basen, plac zabaw),
greenery and water (warzywnik, sad, drzewo, rabata, oczko wodne, kompostownik) and the rest (płot,
szambo, studnia, panele PV, inne).

- Interface in Polish
- Several saved layouts per browser (localStorage), switchable from the cards in the sidebar
- Share a layout as a link (`#plan=…`); links from the previous version (`?state=…`) still open
- Plot breakdown with *powierzchnia biologicznie czynna*, and distances from the selected element
  to each boundary (houses closer than 4 m are flagged)
- Full undo and redo for every change (⌘Z, ⇧⌘Z or Ctrl+Y), each step named in a toast; arrow keys
  move the selected element by 0.5 m, and Obróć turns it by 90°

Next.js 16, React 19, Tailwind 4. No drag library: elements use Pointer Events with
`touch-action: none`, so a vertical touch drag moves the element instead of scrolling the page.

```bash
npm install
npm run dev
npm run generate:icons   # rebuilds app/icon.svg, apple-icon.png and favicon.ico
```
