const fs = require('fs');
const path = require('path');

const config = {
  PORTAL: 'customer',
  API_BASE_URL: process.env.KAAMZO_API_BASE_URL || 'http://localhost:4000',
  FIREBASE_CONFIG: {
    apiKey: process.env.FIREBASE_API_KEY || '',
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.FIREBASE_APP_ID || '',
    measurementId: process.env.FIREBASE_MEASUREMENT_ID || ''
  }
};

const outPath = path.join(__dirname, 'assets', 'kaamzo-config.js');
fs.writeFileSync(outPath, `window.KAAMZO_CONFIG = ${JSON.stringify(config, null, 2)};\n`, 'utf8');
console.log('[Build] Generated assets/kaamzo-config.js from environment variables.');
