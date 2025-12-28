const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    path: '/api/socket',
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
    },
  });

  // Store connected clients
  const clients = new Map();

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    clients.set(socket.id, { socket, rooms: new Set() });

    // Handle location updates
    socket.on('location:update', (data) => {
      // Broadcast to relevant rooms (e.g., fleet tracking)
      socket.broadcast.emit('user:location', {
        id: socket.id,
        ...data,
      });
    });

    // Handle route room joining (for real-time route updates)
    socket.on('route:join', ({ routeId }) => {
      socket.join(`route:${routeId}`);
      const client = clients.get(socket.id);
      if (client) {
        client.rooms.add(`route:${routeId}`);
      }
    });

    socket.on('route:leave', ({ routeId }) => {
      socket.leave(`route:${routeId}`);
      const client = clients.get(socket.id);
      if (client) {
        client.rooms.delete(`route:${routeId}`);
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      clients.delete(socket.id);
    });
  });

  // Simulate traffic updates every 30 seconds
  setInterval(() => {
    io.emit('traffic:update', {
      timestamp: new Date(),
      segments: [],
      incidents: [],
    });
  }, 30000);

  // Simulate random incidents
  const incidentTypes = ['accident', 'closure', 'hazard', 'construction'];
  const severities = ['minor', 'moderate', 'major', 'severe'];

  setInterval(() => {
    // Randomly emit new incident (10% chance per minute)
    if (Math.random() < 0.1) {
      const incident = {
        id: `inc-${Date.now()}`,
        type: incidentTypes[Math.floor(Math.random() * incidentTypes.length)],
        severity: severities[Math.floor(Math.random() * severities.length)],
        location: {
          lat: 10.7769 + (Math.random() - 0.5) * 0.05,
          lng: 106.7009 + (Math.random() - 0.5) * 0.05,
        },
        title: 'New incident reported',
        reportedAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
      };
      io.emit('incident:new', incident);
    }
  }, 60000);

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> Socket.io server running on /api/socket`);
  });
});

