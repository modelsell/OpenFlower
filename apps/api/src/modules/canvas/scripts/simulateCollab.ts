import WebSocket from 'ws';

const base = process.env.API_BASE || 'http://localhost:3000';
const room = process.env.CANVAS_ID || 'test_room';
const url = base.replace('http', 'ws') + `/api/canvas/yjs/${room}`;

function connectOnce() {
  const ws = new WebSocket(url);
  ws.on('open', () => {
    ws.send(new Uint8Array([0]));
  });
  ws.on('message', () => {});
  ws.on('error', () => {});
  ws.on('close', () => {});
  return ws;
}

const a = connectOnce();
const b = connectOnce();

setTimeout(() => {
  try {
    a.close();
  } catch {}
}, 1000);
setTimeout(() => {
  try {
    connectOnce();
  } catch {}
}, 1500);
setTimeout(() => {
  try {
    b.close();
  } catch {}
}, 2000);
setTimeout(() => {
  process.exit(0);
}, 4000);
