import { io } from 'socket.io-client';

let socket = null;

const getSocketUrl = () => {
  if (typeof window !== 'undefined') {
    if (window.location.port === '3000') {
      return 'http://localhost:5000';
    }
    return window.location.origin;
  }
  return 'http://localhost:5000';
};

export const initSocketConnection = (userId) => {
  if (socket) {
    socket.disconnect();
  }
  
  socket = io(getSocketUrl(), {
    transports: ['polling', 'websocket'],
    reconnection: true,
  });
  
  socket.on('connect', () => {
    socket.emit('join_board');
    if (userId) {
      socket.emit('join_user_room', userId);
    }
  });
  
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
