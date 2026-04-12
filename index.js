const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);

// 🚀 GÜNCELLENDİ: RENDER UYUMU VE KOPMA KORUMASI EKLENDİ
const io = new Server(server, {
  cors: {
    origin: "*", // Mobil uygulamadan gelen isteklere izin ver
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,   // Tolerans: Cihazdan 60 saniye ses çıkmazsa anca o zaman kopart
  pingInterval: 25000,  // Kalp Atışı: Her 25 saniyede bir cihazı yokla (Uyumayı engeller)
  transports: ['websocket', 'polling'], // Render proxy engellerine karşı yedekli yol
  connectionStateRecovery: {
    maxDisconnectionDuration: 10000 // Tünele girip çıkan cihazı 10 sn içinde aynı odaya geri al
  }
});

// Biri sunucuya bağlandığında
io.on('connection', (socket) => {
  console.log(`Yeni bir kullanıcı bağlandı: ${socket.id}`);

  // Odaya Katılma İşlemi
  socket.on('join_room', (roomCode) => {
    socket.join(roomCode);
    console.log(`Kullanıcı ${socket.id}, ${roomCode} numaralı odaya katıldı.`);
    
    // Odadakilere birinin geldiğini haber ver
    socket.to(roomCode).emit('user_joined', { message: 'Yeni biri odaya katıldı!' });
  });

  // 🚀 FİLM/DİZİ DEĞİŞTİRME SİNYALİ (Biri film açınca diğerlerinde de açılır)
  socket.on('change_media', (data) => {
    socket.to(data.room).emit('receive_media', data);
    console.log(`Oda ${data.room}: Yeni bir içerik açıldı!`);
  });

  // Filmi Oynatma Sinyali
  socket.on('play_video', (data) => {
    // Sinyali gönderen hariç, o odadaki herkese ilet
    socket.to(data.room).emit('receive_play', data.time);
    console.log(`Oda ${data.room}: Oynat sinyali (Saniye: ${data.time})`);
  });

  // Filmi Durdurma Sinyali
  socket.on('pause_video', (data) => {
    socket.to(data.room).emit('receive_pause', data.time);
    console.log(`Oda ${data.room}: Durdur sinyali (Saniye: ${data.time})`);
  });

  // İleri/Geri Sarma Sinyali
  socket.on('seek_video', (data) => {
    socket.to(data.room).emit('receive_seek', data.time);
    console.log(`Oda ${data.room}: Sarma sinyali (Saniye: ${data.time})`);
  });

    // 🚀 YENİ: Emoji Fırlatma Sinyali
  socket.on('send_emoji', (data) => {
    socket.to(data.room).emit('receive_emoji', data.emoji);
  });

  // Biri uygulamadan çıktığında
  socket.on('disconnect', () => {
    console.log(`Kullanıcı ayrıldı: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`KlastV Sunucusu ${PORT} portunda başarıyla çalışıyor! 🚀`);
});
