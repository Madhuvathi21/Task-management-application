const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join user-specific notification room
    socket.on('join_user_room', (userId) => {
      socket.join(`user:${userId}`);
      console.log(`Socket ${socket.id} joined user room: user:${userId}`);
    });

    // Join general board updates room
    socket.on('join_board', () => {
      socket.join('board');
      console.log(`Socket ${socket.id} joined room: board`);
    });

    // Leave general board updates room
    socket.on('leave_board', () => {
      socket.leave('board');
      console.log(`Socket ${socket.id} left room: board`);
    });

    // Join task-specific room (for comments and details updates)
    socket.on('join_task', (taskId) => {
      socket.join(`task:${taskId}`);
      console.log(`Socket ${socket.id} joined room: task:${taskId}`);
    });

    // Leave task-specific room
    socket.on('leave_task', (taskId) => {
      socket.leave(`task:${taskId}`);
      console.log(`Socket ${socket.id} left room: task:${taskId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = initSocket;
