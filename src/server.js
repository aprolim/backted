// Cargar variables de entorno AL INICIO del archivo
require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});
app.set('socketio', io);
// Almacenamiento simple de conexiones
const connectedUsers = new Map();

// Configuración de Socket.io
io.on('connection', (socket) => {
  console.log('🔌 Usuario conectado:', socket.id);

  socket.on('join-user', (userId) => {
    socket.join(`user-${userId}`);
    connectedUsers.set(socket.id, userId);
    console.log(`👤 Usuario ${userId} unido a la sala user-${userId}`);
    
    socket.to('admin-room').emit('user-status-changed', {
      userId,
      isOnline: true,
      socketId: socket.id
    });
  });

  socket.on('join-admin', () => {
    socket.join('admin-room');
    console.log('🛡️  Admin unido a admin-room');
  });
socket.on('send-message', (messageData) => {
  console.log('📨 Mensaje enviado:', messageData);
  // socket.to(`user-${messageData.to}`).emit('new-message', messageData); // ← ¿DUPLICADO?
  // socket.to('admin-room').emit('message-sent', messageData); // ← ¿DUPLICADO?
  console.log('   📝 Mensaje recibido pero NO reenviado:', messageData.content.substring(0, 50) + '...');
});

  socket.on('location-update', (locationData) => {
    console.log('📍 Ubicación actualizada:', locationData);
    socket.to('admin-room').emit('employee-location-updated', locationData);
  });

  socket.on('disconnect', () => {
    const userId = connectedUsers.get(socket.id);
    console.log('🔴 Usuario desconectado:', socket.id, 'User ID:', userId);
    
    if (userId) {
      socket.to('admin-room').emit('user-status-changed', {
        userId,
        isOnline: false,
        socketId: socket.id
      });
      connectedUsers.delete(socket.id);
    }
  });
});

// VERIFICAR que está usando la variable de entorno
const PORT = process.env.PORT || 3000;

console.log('🔍 Variables de entorno cargadas:');
console.log('   PORT:', process.env.PORT);
console.log('   NODE_ENV:', process.env.NODE_ENV);
console.log('   CLIENT_URL:', process.env.CLIENT_URL);

server.listen(PORT, () => {
  console.log('🚀 Servidor ejecutándose en puerto', PORT);
  console.log('📊 Endpoints disponibles:');
  console.log(`   GET  http://localhost:${PORT}/api/health`);
  console.log(`   GET  http://localhost:${PORT}/api/users`);
  console.log(`   GET  http://localhost:${PORT}/api/tasks`);
  console.log(`   POST http://localhost:${PORT}/api/messages`);
  console.log(`   POST http://localhost:${PORT}/api/locations`);
  console.log(`🔌 WebSockets activos en: http://localhost:${PORT}`);
});