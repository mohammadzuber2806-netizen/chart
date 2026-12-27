const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const GROUP_SIZE = 50;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || ''; // empty = topic cannot be changed

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 4096 });

// Everything lives in memory only. Nothing is saved to disk.
const groups = new Map(); // group number -> Set of socket ids
let topic = 'Say hello!';

// First group with a free seat, otherwise the lowest unused number.
function findGroup() {
  let n = 1;
  while (groups.has(n) && groups.get(n).size >= GROUP_SIZE) n++;
  if (!groups.has(n)) groups.set(n, new Set());
  return n;
}

const room = n => 'group-' + n;
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const sendCount = n => io.to(room(n)).emit('count', groups.get(n)?.size || 0);

function leave(socket) {
  const { group, name } = socket.data;
  if (!group) return;
  socket.data.group = null;
  socket.leave(room(group));
  const members = groups.get(group);
  members.delete(socket.id);
  if (members.size === 0) return groups.delete(group);
  io.to(room(group)).emit('notice', name + ' left');
  sendCount(group);
}

io.on('connection', socket => {
  socket.on('join', (rawName, reply) => {
    const name = clean(rawName, 20);
    if (typeof reply !== 'function' || !name || socket.data.group) return;
    const group = findGroup();
    groups.get(group).add(socket.id);
    Object.assign(socket.data, { group, name });
    socket.join(room(group));
    reply({ group, topic, size: GROUP_SIZE });
    socket.to(room(group)).emit('notice', name + ' joined');
    sendCount(group);
  });

  socket.on('message', raw => {
    const { group, name, last } = socket.data;
    const text = clean(raw, 500);
    if (!group || !text || Date.now() - (last || 0) < 700) return; // simple spam limit
    socket.data.last = Date.now();
    io.to(room(group)).emit('message', { name, text, from: socket.id });
  });

  socket.on('set-topic', (data, reply) => {
    if (typeof reply !== 'function') return;
    if (Date.now() - (socket.data.tried || 0) < 2000) return reply('Wait 2 seconds and try again.');
    socket.data.tried = Date.now();
    if (!ADMIN_PASSWORD || data?.password !== ADMIN_PASSWORD) return reply('Wrong password.');
    const next = clean(data.topic, 300);
    if (!next) return reply('Topic is empty.');
    topic = next;
    io.emit('topic', topic);
    reply('Topic updated.');
  });

  socket.on('leave', () => leave(socket));
  socket.on('disconnect', () => leave(socket)); // closing the tab also removes them
});

server.listen(PORT, () => console.log('Running on http://localhost:' + PORT));
