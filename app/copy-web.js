// Copies Run Fly Jump from the website folder into the folder the app is built from.
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '..', 'rush'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(from, www, { recursive: true, filter: f => path.basename(f) !== 'setup' });
