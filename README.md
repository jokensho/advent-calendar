# 24 Songs

A single-song advent calendar: twenty-four ornaments hang from a string of lights, one song behind each door from the first of December to Christmas Eve. Doors you have missed stay open.

Live: https://jokensho.github.io/advent-calendar/

## What it does

- Each door opens a song with an embedded YouTube player and links to Deezer, Spotify and, where one exists, Bandcamp.
- The player can be minimized to a bar along the bottom edge and the song keeps playing. Opening another door meanwhile shows that song without a player, with a button to play it instead.
- **Save this day** puts a star on a door and lists it under Saved days. **Reset calendar** in the footer forgets opened and saved doors.
- The next door unlocks at midnight without a reload, so a song that is playing is not interrupted.
- On 25 December a gift door plays all twenty-four songs as one playlist.
- **Send as postcard** opens a view with a note, a live preview and a link to copy for `postcard.html`: a small card carrying the song, a short note and the date. The whole card is in the link, so nothing is stored on a server.
- Arrow keys move between doors.
- Opened and saved doors are remembered in your browser only. Outside December every door opens as a preview.
- Test hooks: `?d=2026-12-24` pretends it is noon on that date, and `?peek=1` opens every door and the gift.

## Files

- `index.html`: the page markup.
- `styles.css`: all styling.
- `songs.js`: the twenty-four songs as one hand-editable list. Editing a song needs no other change.
- `app.js`: the behaviour: the doors, the song views, saving, the postcard dialog, the clock and the snow.
- `postcard.html` and `js/postcard.js`: the postcard page and the module that reads a card from the link.

## Notes

- YouTube refuses to play inside a page opened straight from disk (Error 153), so serve the folder over http when running it locally. The page shows the exact commands when it is opened from disk.
- The years shown are the year a song was first released. Where only the year of the edition is known, the door says "this edition".
