const fs = require('fs');
const path = require('path');

const config = Object.fromEntries(
  Object.entries(process.env).filter(([key, value]) => key.startsWith('REACT_APP_') && value)
);

const filePath = path.join(__dirname, '..', '..', 'build', 'runtime-config.js');
const content = `window.__APP_CONFIG__ = ${JSON.stringify(config, null, 2)};\n`;

fs.writeFileSync(filePath, content);
