// A postcard is a small shareable message about one thing worth hearing: a title, an artist, a cover address,
// a YouTube id when it plays in full, a line of your own, the day, and sometimes a style (winter).
// The whole card travels inside a link
// (after the #), so no server ever sees it. Pure: used by the page and by postcard.html.

var MAX = { t: 140, a: 100, m: 220, to: 40, s: 24, d: 24, k: 16, st: 2 };
// covers may only come from hosts the site already uses, so a link cannot point the card at a tracker
var COVER_HOSTS = [
  "cdn-images.dzcdn.net",
  "i.ytimg.com",
  "i.scdn.co",
  "mosaic.scdn.co",
  "thumbnailer.mixcloud.com",
  "e-cdn-images.dzcdn.net",
];
// the styles a card may wear: "" is the plain card, "w" the winter one. Anything else reads as plain.
var STYLES = ["w"];

function clip(v, n) {
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, n);
}

// Clean a style the way the other fields are cleaned: short, and only a style the page knows.
function cleanStyle(v) {
  v = clip(v, MAX.st);
  return STYLES.indexOf(v) >= 0 ? v : "";
}

// The remote address of an item's picture, if it has one a friend's browser could load.
export function remoteCover(it) {
  if (it.md5)
    return (
      "https://cdn-images.dzcdn.net/images/" +
      (it.kind === "artist" ? "artist" : "cover") +
      "/" +
      it.md5 +
      "/250x250-000000-80-0-0.jpg"
    );
  if (it.url && /^https:\/\//.test(it.url)) return it.url;
  if (it.yt && it.kind === "video") return "https://i.ytimg.com/vi/" + it.yt + "/mqdefault.jpg";
  return "";
}

function coverAllowed(u) {
  try {
    var x = new URL(u);
    return x.protocol === "https:" && COVER_HOSTS.indexOf(x.hostname) >= 0;
  } catch (e) {
    return false;
  }
}

// Build a card from an item (and what the person wrote). yt is passed only when it plays in full,
// style only when the card should wear the winter dress.
export function makeCard(it, message, to, date, yt, style) {
  var d = date instanceof Date ? date : new Date();
  var stamp = it.year ? String(it.year) : it.tracks ? it.tracks + " tracks" : it.kind || "";
  var cover = remoteCover(it);
  return {
    v: 1,
    t: clip(it.title, MAX.t),
    a: clip(it.artist || "", MAX.a),
    c: coverAllowed(cover) ? cover : "",
    y: /^[\w-]{11}$/.test(yt || "") ? yt : "",
    m: clip(message, MAX.m),
    to: clip(to, MAX.to),
    s: clip(stamp, MAX.s),
    k: clip(it.kind || "", MAX.k),
    st: cleanStyle(style),
    d:
      d.getDate() +
      " " +
      ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()] +
      " " +
      d.getFullYear(),
  };
}

function b64url(bytes) {
  var s = "";
  bytes.forEach(function (b) {
    s += String.fromCharCode(b);
  });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(str) {
  var s = String(str).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  var bin = atob(s),
    out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// The text that goes after the # in a postcard link.
export function encodeCard(card) {
  return b64url(Array.from(new TextEncoder().encode(JSON.stringify(card))));
}

// Read the text after the #. Returns {ok: true, card} with every field cleaned, or {ok: false, reason}.
export function decodeCard(text) {
  var raw;
  try {
    raw = JSON.parse(new TextDecoder().decode(fromB64url(String(text || "").replace(/^#/, ""))));
  } catch (e) {
    return { ok: false, reason: "This link is not a postcard." };
  }
  if (!raw || typeof raw !== "object" || raw.v !== 1 || !raw.t)
    return { ok: false, reason: "This postcard is empty or from a newer version." };
  var card = {
    v: 1,
    t: clip(raw.t, MAX.t),
    a: clip(raw.a, MAX.a),
    m: clip(raw.m, MAX.m),
    to: clip(raw.to, MAX.to),
    s: clip(raw.s, MAX.s),
    k: clip(raw.k, MAX.k),
    d: clip(raw.d, MAX.d),
    c: coverAllowed(raw.c) ? raw.c : "",
    y: /^[\w-]{11}$/.test(raw.y || "") ? raw.y : "",
    st: cleanStyle(raw.st),
  };
  return { ok: true, card: card };
}

// Where a friend can look for the music when the card carries no playable id.
export function searchLinks(card) {
  var q = encodeURIComponent((card.a ? card.a + " " : "") + card.t);
  return [
    ["YouTube", "https://www.youtube.com/results?search_query=" + q],
    ["Bandcamp", "https://bandcamp.com/search?q=" + q],
    ["Deezer", "https://www.deezer.com/search/" + q],
  ];
}
