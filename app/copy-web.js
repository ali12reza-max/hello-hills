// Copies Foxbolt from the website folder into the folder the app is built from.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });
const page = fs.readFileSync(path.join(root, 'foxbolt', 'index.html'), 'utf8');
fs.writeFileSync(path.join(www, 'index.html'), page.replaceAll('../fonts/', 'fonts/'));
fs.copyFileSync(path.join(root, 'foxbolt', 'icon.png'), path.join(www, 'icon.png'));
for (const f of ['baloo-2-latin-800-normal.woff2', 'LICENSE']) fs.copyFileSync(path.join(root, 'fonts', f), path.join(www, 'fonts', f));
