const net = require('net');
const { exec } = require('child_process');

const URL = 'http://localhost:3000/admin.html';

function openBrowser() {
  exec(`start "" "${URL}"`, { windowsHide: true });
}

const sock = net.connect({ host: '127.0.0.1', port: 3000 });
sock.once('connect', () => {
  sock.destroy();
  console.log('Server already running on http://localhost:3000 — opening admin...');
  openBrowser();
  setTimeout(() => process.exit(0), 600);
});
sock.once('error', () => {
  sock.destroy();
  console.log('Starting commission site server on http://localhost:3000 ...');
  require('./server.js');
  setTimeout(openBrowser, 800);
});
