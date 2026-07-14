let ioInstance = null;

const initSocket = (server) => {
  const { Server } = require('socket.io');
  ioInstance = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance.on('connection', (socket) => {
    console.log(`Socket Client Connected: ${socket.id}`);

    socket.on('join_candidate_room', (candidateId) => {
      socket.join(candidateId);
      console.log(`Socket ${socket.id} joined room: ${candidateId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket Client Disconnected: ${socket.id}`);
    });
  });

  return ioInstance;
};

const getIO = () => {
  return ioInstance;
};

/**
 * Broadcasts progress updates of candidate resume processing.
 * @param {string} candidateId - Candidate DB record ID
 * @param {number} progress - Processing status percent (0-100)
 * @param {string} statusText - Description of the current action
 */
const emitProgress = (candidateId, progress, statusText) => {
  if (ioInstance) {
    ioInstance.to(candidateId).emit('processing_progress', {
      candidateId,
      progress,
      status: statusText,
    });
    // Also emit global updates for dashboard view
    ioInstance.emit('global_pipeline_update', {
      candidateId,
      progress,
      status: statusText,
    });
  }
};

module.exports = {
  initSocket,
  getIO,
  emitProgress,
};
