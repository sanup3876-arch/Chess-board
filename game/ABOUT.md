# Chess Master - Rewarded Ad Mode (HTML/CSS/JS)

A simple, playable browser-based Chess game with a built-in **Rewarded Ad Mode (Demo)**.

## How to Run
1. Extract the ZIP file.
2. Open `index.html` in any web browser (Chrome, Edge, Safari, Mobile Browser).

## Features
- Player (White) vs AI (Black) chess board.
- **Rewarded Ad Mode:** Click **"Watch Ad to Undo"** during the game or when you lose to simulate a 5-second rewarded video ad and revive/undo your last move.
- **Auto-promotion:** Pawns automatically promote to a Queen on the last rank.
- **Full rules:** check, checkmate, stalemate, castling and en passant.

## Adding Real Ads (Google AdMob)
When packaging this web app into an Android APK (e.g., via Cordova, Capacitor, GDevelop, or Godot), replace the `showRewardedAd()` function in `script.js` with your AdMob Rewarded Ad SDK call and pass your **Rewarded Ad Unit ID**.

## Play with friends
- 2 players on one phone, or online with a room code and chat (uses PeerJS).
