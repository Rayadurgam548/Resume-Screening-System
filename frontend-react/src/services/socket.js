import { io } from 'socket.io-client';

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:5000';

let socket = null;

export const initiateSocketConnection = () => {
  if (socket) return socket;

  socket = io(GATEWAY_URL, {
    transports: ['websocket'],
  });

  socket.on('connect', () => {
    console.log('Realtime Gateway connected:', socket.id);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinCandidateProgressRoom = (candidateId) => {
  if (socket) {
    socket.emit('join_candidate_room', candidateId);
  }
};

export const subscribeToProgress = (cb) => {
  if (!socket) return;
  socket.on('processing_progress', (data) => {
    cb(null, data);
  });
};

export const subscribeToGlobalPipelineUpdates = (cb) => {
  if (!socket) return;
  socket.on('global_pipeline_update', (data) => {
    cb(null, data);
  });
};
