const { verifyToken } = require('../services/jwt');
const User = require('../models/User');
const { getAuctionId, getPublicAuctionState, startAuction, placeBid, finalizeIfExpired, adminStartTimer, adminSellPlayer, adminSkipPlayer, resetAuction } = require('../services/auctionEngine');

let intervalStarted = false;

function registerSocketHandlers(io) {
  if (!intervalStarted) {
    intervalStarted = true;

    setInterval(async () => {
      try {
        const result = await finalizeIfExpired();
        if (result.changed) {
          const state = await getPublicAuctionState();
          io.to(getAuctionId()).emit('auction:state', state);
        }
      } catch (err) {
        console.error('finalizeIfExpired error', err);
      }
    }, 500);
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId).lean();
      if (!user) {
        return next(new Error('UNAUTHORIZED'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', async (socket) => {
    const auctionRoom = getAuctionId();
    socket.join(auctionRoom);

    const state = await getPublicAuctionState();
    socket.emit('auction:state', state);

    socket.on('auction:start', async () => {
      if (socket.user.role !== 'admin') {
        socket.emit('auction:error', { error: 'FORBIDDEN' });
        return;
      }

      try {
        await startAuction();
        const newState = await getPublicAuctionState();
        io.to(auctionRoom).emit('auction:state', newState);
      } catch (err) {
        socket.emit('auction:error', { error: err.message || 'ERROR' });
      }
    });

    socket.on('bid:place', async (payload) => {
      try {
        await placeBid({ user: socket.user, amountPkr: payload?.amountPkr });
        const newState = await getPublicAuctionState();
        io.to(auctionRoom).emit('auction:state', newState);
      } catch (err) {
        socket.emit('bid:error', { error: err.message || 'ERROR' });
      }
    });

    socket.on('admin:startTimer', async () => {
      if (socket.user.role !== 'admin') return socket.emit('auction:error', { error: 'FORBIDDEN' });
      try {
        await adminStartTimer();
        const s = await getPublicAuctionState();
        io.to(auctionRoom).emit('auction:state', s);
      } catch (err) { socket.emit('auction:error', { error: err.message }); }
    });

    socket.on('admin:sell', async () => {
      if (socket.user.role !== 'admin') return socket.emit('auction:error', { error: 'FORBIDDEN' });
      try {
        await adminSellPlayer();
        const s = await getPublicAuctionState();
        io.to(auctionRoom).emit('auction:state', s);
      } catch (err) { socket.emit('auction:error', { error: err.message }); }
    });

    socket.on('admin:skip', async () => {
      if (socket.user.role !== 'admin') return socket.emit('auction:error', { error: 'FORBIDDEN' });
      try {
        await adminSkipPlayer();
        const s = await getPublicAuctionState();
        io.to(auctionRoom).emit('auction:state', s);
      } catch (err) { socket.emit('auction:error', { error: err.message }); }
    });

    socket.on('admin:reset', async () => {
      if (socket.user.role !== 'admin') return socket.emit('auction:error', { error: 'FORBIDDEN' });
      try {
        await resetAuction();
        const s = await getPublicAuctionState();
        io.to(auctionRoom).emit('auction:state', s);
      } catch (err) { socket.emit('auction:error', { error: err.message }); }
    });
  });
}

module.exports = { registerSocketHandlers };
