require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Datos de prueba en memoria
const users = [
  { _id: '1', name: 'Juan Pérez', role: 'employee', isOnline: true },
  { _id: '2', name: 'María García', role: 'employee', isOnline: false },
  { _id: '3', name: 'Carlos López', role: 'employee', isOnline: true },
  { _id: '4', name: 'Admin', role: 'admin', isOnline: true }
];

const tasks = [
  { 
    _id: '1', 
    title: 'Revisión de sitio A', 
    description: 'Realizar inspección completa del sitio de construcción A',
    assignedTo: '1', 
    status: 'pending',
    priority: 'high',
    createdAt: new Date()
  },
  { 
    _id: '2', 
    title: 'Entrega de documentos', 
    description: 'Entregar documentación en oficina central',
    assignedTo: '2', 
    status: 'completed',
    priority: 'medium',
    createdAt: new Date()
  },
  { 
    _id: '3', 
    title: 'Mantenimiento equipo B', 
    description: 'Realizar mantenimiento preventivo al equipo B',
    assignedTo: '3', 
    status: 'in-progress',
    priority: 'urgent',
    createdAt: new Date()
  }
];

const messages = [
  {
    _id: '1',
    from: 'admin',
    to: '1',
    content: 'Buenos días, ¿cómo está el avance?',
    priority: 'normal',
    status: 'read',
    createdAt: new Date(Date.now() - 3600000) // 1 hora atrás
  },
  {
    _id: '2', 
    from: 'admin',
    to: '1',
    content: 'URGENTE: Cliente espera en sitio C',
    priority: 'urgent',
    status: 'sent',
    createdAt: new Date(Date.now() - 1800000) // 30 minutos atrás
  }
];

const app = express();

// Middlewares
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

// Rutas de la API
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Servidor funcionando' });
});

// Obtener todos los usuarios
app.get('/api/users', (req, res) => {
  res.json(users);
});

// Obtener usuario por ID
app.get('/api/users/:id', (req, res) => {
  const user = users.find(u => u._id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }
  res.json(user);
});

// Actualizar estado de usuario (online/offline)
app.patch('/api/users/:id/status', (req, res) => {
  const user = users.find(u => u._id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }
  
  user.isOnline = req.body.isOnline;
  res.json(user);
});

// Obtener todas las tareas
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

// Crear nueva tarea
app.post('/api/tasks', (req, res) => {
  const newTask = {
    _id: Date.now().toString(),
    ...req.body,
    createdAt: new Date()
  };
  tasks.push(newTask);
  res.status(201).json(newTask);
});

// Obtener todos los mensajes
app.get('/api/messages', (req, res) => {
  res.json(messages);
});

// Enviar mensaje
app.post('/api/messages', (req, res) => {
  const { from, to, content, priority = 'normal', status = 'sent' } = req.body;
  
  // ✅ VERIFICAR que el mensaje tenga estructura correcta
  const newMessage = {
    _id: from === 'admin' ? Date.now().toString() : `emp-${Date.now()}`,
    from,
    to,
    content,
    priority,
    status,
    createdAt: new Date()
  };
  
  console.log('💾 Guardando mensaje en backend:', newMessage);
  
  messages.push(newMessage);
  
  // ✅ EMITIR por WebSocket para todas las partes
  if (req.app.get('socketio')) {
    const io = req.app.get('socketio');
    
    // Emitir al destinatario
    io.to(`user-${to}`).emit('new-message', newMessage);
    
    // Emitir a la sala admin para que vea el mensaje del empleado
    if (from !== 'admin') {
      io.to('admin-room').emit('new-message', newMessage);
    }
    
    console.log('📢 Mensaje emitido por WebSocket');
  }
  
  res.status(201).json(newMessage);
});

// Marcar mensaje como leído
app.patch('/api/messages/:id/read', (req, res) => {
  const message = messages.find(m => m._id === req.params.id);
  if (!message) {
    return res.status(404).json({ error: 'Mensaje no encontrado' });
  }
  
  message.status = 'read';
  message.readAt = new Date();
  res.json(message);
});

// Obtener mensajes de un usuario
app.get('/api/users/:userId/messages', (req, res) => {
  const userMessages = messages.filter(
    msg => msg.to === req.params.userId || msg.from === req.params.userId
  );
  res.json(userMessages);
});

// Ruta de ubicación - actualizar ubicación de usuario
app.post('/api/locations', (req, res) => {
  const { userId, location, address } = req.body;
  
  const locationUpdate = {
    _id: Date.now().toString(),
    userId,
    location,
    address,
    timestamp: new Date()
  };
  
  // En una app real, guardarías en la base de datos
  console.log('Ubicación actualizada:', locationUpdate);
  
  res.status(201).json(locationUpdate);
});

// Ruta 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

module.exports = app;