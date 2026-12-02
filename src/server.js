const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
    }
});

const port = process.env.PORT || 4000;

const users = [];

io.on('connection', (socket) => {
  console.log("Usuário conectado:", socket.id);

  socket.on("join", (name) => {
    const user = {
      id: socket.id,
      name: name.trim()
    };

    const alreadyJoined = users.some((user) => user.id === socket.id);

    if (alreadyJoined || !user.name) {
      return;
    }

    users.push(user);

    console.log(`${user.name} entrou no chat`);

    io.emit("users", users);
  });

  socket.on("private-message", (data) => {
    const sender = users.find((user) => user.id === socket.id);
    const receiver = users.find((user) => user.id === data.receiverId);

    if (!sender || !receiver || !data.message.trim()) {
      return;
    }

    const messageData = {
      senderId: sender.id,
      receiverId: receiver.id,
      name: sender.name,
      message: data.message.trim(),
      time: data.time
    };

    console.log(
      `Mensagem de ${sender.name} para ${receiver.name}: ${messageData.message}`
    );

    socket.emit("private-message", messageData);

    io.to(receiver.id).emit("private-message", messageData);
  });

  socket.on("disconnect", () => {
    const index = users.findIndex((user) => user.id === socket.id);

    if (index !== -1) {
      const user = users[index];

      users.splice(index, 1);

      console.log(`${user.name} saiu do chat`);

      io.emit("users", users);
    }
  });
});

server.listen(port, () => {
  console.log(`Servidor rodando na porta ${port}`);
});