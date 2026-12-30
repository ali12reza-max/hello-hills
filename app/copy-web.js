// Copies the game from the repository root into the folder the app is built from.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), www = path.join(__dirname, 'www');
fs.mkdirSync(www, { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(www, 'index.html'));
fs.cpSync(path.join(root, 'fonts'), path.join(www, 'fonts'), { recursive: true });
