// Copies Coco Man, and the pictures, music and code it shares with Run Fly Jump, into the folder the app is built from.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(path.join(root, 'coco'), path.join(www, 'coco'), { recursive: true });
for (const f of ['lib', 'photos', 'sounds', 'countries.js', 'music.js', 'photos.js', 'places.js', 'songs.js', 'sounds.js', 'world.js'])
  fs.cpSync(path.join(root, 'rush', f), path.join(www, 'rush', f), { recursive: true });
// The app opens index.html at the top, so the game's page is put there and told where its files are.
const page = path.join(www, 'coco', 'index.html');
fs.writeFileSync(path.join(www, 'index.html'), fs.readFileSync(page, 'utf8').replace('<head>', '<head><base href="/coco/">'));
fs.rmSync(page);
