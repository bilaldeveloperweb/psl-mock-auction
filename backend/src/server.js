const http = require('http');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

const { connectDb } = require('./db');
const { ensureAdminSeeded } = require('./services/adminSeed');
const authRoutes = require('./routes/authRoutes');
const auctionRoutes = require('./routes/auctionRoutes');
const teamRoutes = require('./routes/teamRoutes');
const playerRoutes = require('./routes/playerRoutes');
const { registerSocketHandlers } = require('./sockets/registerSocketHandlers');

dotenv.config();

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI;

async function main() {
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI');
  }

  await connectDb(MONGODB_URI);
  await ensureAdminSeeded();

  const app = express();
  const corsOpts = CLIENT_ORIGIN === '*'
    ? { origin: true, credentials: true }
    : { origin: CLIENT_ORIGIN, credentials: true };
  app.use(cors(corsOpts));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRoutes);
  app.use('/api/auction', auctionRoutes);
  app.use('/api/teams', teamRoutes);
  app.use('/api/players', playerRoutes);

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: corsOpts
  });

  registerSocketHandlers(io);

  httpServer.listen(PORT, () => {
    console.log(`Backend listening on :${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
