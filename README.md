# tennis-helper

React TypeScript helpers for tennis scoring.

## Install From GitHub

```sh
npm install github:owner/tennis-helper
```

React and React DOM are peer dependencies.

The package builds automatically during git installation through the `prepare`
script, so the `dist` folder does not need to be committed.

## Button Click Logging

```ts
import { useButtonClickLogger } from "tennis-helper";

const storageKey = "tennis-helper:button-click-events";

const gameState = {
  server: "Player A",
  points: [40, 30],
  sets: [
    [6, 4],
    [2, 1]
  ]
};

useButtonClickLogger({
  getGameState: () => gameState,
  storageKey
});
```

Every click on a `button` is appended to `localStorage` with a snapshot of the
native click event, clicked button, DOM path, current game state, and
`buttonPressCount`. By default the hook keeps one log entry for every button
press. Pass `maxEntries` only when you intentionally want to cap the stored
history.

## Scripts

```sh
npm run typecheck
npm run build
npm run clean
```
