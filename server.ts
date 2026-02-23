// server.ts
import { createServer } from 'node:http';
import next from 'next';
import { Server } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000');

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

type Board = (number | null)[]; // 81 cells: 9×9

interface Player {
  id: string;
  username: string;
  board: Board;
  marked: Set<number>;
  connected: boolean;
}

interface Room {
  id: string;
  hostId: string;
  players: Map<string, Player>;
  drawn: Set<number>;
  state: 'WAITING' | 'PLAYING' | 'FINISHED';
  winner?: string;
}

const rooms = new Map<string, Room>();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new Server(httpServer, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: { origin: '*' },
    pingInterval: 25000,     // ping mỗi 25s để giữ kết nối
    pingTimeout: 60000,      // timeout sau 60s
    upgradeTimeout: 10000,
  });

  function generate9x9LotoBoard(): Board {
    const board: Board = Array(81).fill(null);
    const size = 9;
    const numbersPerRowCol = 5;

    const columnRanges: [number, number][] = Array.from({ length: size }, (_, i) => {
      const min = i * 10 + 1;
      const max = i === 8 ? 90 : min + 9;
      return [min, max];
    });

    const used = new Set<number>();

    // Đặt 5 số cho mỗi hàng
    for (let row = 0; row < size; row++) {
      const chosenCols = new Set<number>();
      while (chosenCols.size < numbersPerRowCol) {
        const col = Math.floor(Math.random() * size);
        chosenCols.add(col);
      }

      const rowNums: number[] = [];
      for (const col of chosenCols) {
        const [min, max] = columnRanges[col];
        let num: number;
        do {
          num = Math.floor(Math.random() * (max - min + 1)) + min;
        } while (used.has(num));

        used.add(num);
        rowNums.push(num);
      }
      rowNums.sort((a, b) => a - b);

      let idx = 0;
      for (const col of Array.from(chosenCols).sort((a, b) => a - b)) {
        board[row * size + col] = rowNums[idx++];
      }
    }

    // Sort tăng dần theo cột
    for (let col = 0; col < size; col++) {
      const colNums: number[] = [];
      for (let r = 0; r < size; r++) {
        const n = board[r * size + col];
        if (n !== null) colNums.push(n);
      }
      colNums.sort((a, b) => a - b);
      let idx = 0;
      for (let r = 0; r < size; r++) {
        if (board[r * size + col] !== null) {
          board[r * size + col] = colNums[idx++];
        }
      }
    }

    return board;
  }

  function checkWin(board: Board, marked: Set<number>): boolean {
    const size = 9;
    // Hàng ngang
    for (let r = 0; r < size; r++) {
      const rowNums = board.slice(r * size, (r + 1) * size)
        .filter((n): n is number => n !== null);
      if (rowNums.length === 5 && rowNums.every(n => marked.has(n))) return true;
    }
    // // Cột dọc
    // for (let c = 0; c < size; c++) {
    //   const colNums = [];
    //   for (let r = 0; r < size; r++) {
    //     const n = board[r * size + c];
    //     if (n !== null) colNums.push(n);
    //   }
    //   if (colNums.length === 5 && colNums.every(n => marked.has(n))) return true;
    // }
    return false;
  }

  io.on('connection', (socket) => {
    console.log(`Connected: ${socket.id}`);

    socket.on('requestBoard', (roomId: string) => {
      const room = rooms.get(roomId);
      if (!room) return;

      const player = room.players.get(socket.id);
      if (player) {
        socket.emit('yourBoard', player.board);
        console.log(`Sent board again to ${socket.id} in room ${roomId}`);
      }
    });

    socket.on('createRoom', ({ username }, callback) => {
      const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
      const board = generate9x9LotoBoard();
      const player: Player = { id: socket.id, username, board, marked: new Set(), connected: true };

      rooms.set(roomId, {
        id: roomId,
        hostId: socket.id,
        players: new Map([[socket.id, player]]),
        drawn: new Set(),
        state: 'WAITING',
      });

      socket.join(roomId);
      callback({ success: true, roomId });

      socket.emit('yourBoard', board);

      io.to(roomId).emit('roomUpdate', {
        id: roomId,
        hostId: socket.id,
        players: [{ id: socket.id, username }],
        state: 'WAITING',
        drawn: [],
      });
    });

    socket.on('joinRoom', ({ roomId, username }, callback) => {
      const room = rooms.get(roomId);
      if (!room) return callback({ success: false, message: 'Phòng không tồn tại' });
      if (room.state !== 'WAITING') return callback({ success: false, message: 'Phòng đã bắt đầu' });
      if (room.players.size >= 20) return callback({ success: false, message: 'Phòng đầy' });

      const board = generate9x9LotoBoard();
      const player: Player = { id: socket.id, username, board, marked: new Set(), connected: true };
      room.players.set(socket.id, player);
      socket.join(roomId);

      callback({ success: true });

      socket.emit('yourBoard', board);

      io.to(roomId).emit('roomUpdate', {
        id: roomId,
        hostId: room.hostId,
        players: Array.from(room.players.entries()).map(([id, p]) => ({ id, username: p.username })),
        state: room.state,
        drawn: Array.from(room.drawn),
      });
    });

    socket.on('startGame', (roomId: string) => {
      const room = rooms.get(roomId);
      if (!room || room.hostId !== socket.id || room.state !== 'WAITING') return;

      room.state = 'PLAYING';
      io.to(roomId).emit('gameStateChanged', { state: 'PLAYING' });
      io.to(roomId).emit('roomUpdate', {
        id: roomId,
        hostId: room.hostId,
        players: Array.from(room.players.entries()).map(([id, p]) => ({ id, username: p.username })),
        state: 'PLAYING',
        drawn: Array.from(room.drawn),
      });
    });

    socket.on('drawNumber', (roomId: string) => {
      const room = rooms.get(roomId);
      if (!room || room.hostId !== socket.id || room.state !== 'PLAYING') return socket.emit('drawRejected', { reason: 'Chỉ chủ phòng mới quay được' });

      let num: number;
      do {
        num = Math.floor(Math.random() * 90) + 1;
      } while (room.drawn.has(num));

      room.drawn.add(num);
      io.to(roomId).emit('spinStart');
      setTimeout(() => {
        io.to(roomId).emit('numberDrawn', num);
      }, 2500);
    });

    socket.on('markNumber', ({ roomId, number }: { roomId: string; number: number }) => {
      const room = rooms.get(roomId);
      if (!room || room.state !== 'PLAYING') return;
      if (!room.drawn.has(number)) return socket.emit('markRejected', { number, reason: 'Số chưa quay' });

      const player = room.players.get(socket.id);
      if (!player) return;

      player.marked.add(number);
      io.to(roomId).emit('playerMarked', { playerId: socket.id, number });

      if (checkWin(player.board, player.marked)) {
        room.state = 'FINISHED';
        room.winner = player.username || socket.id;
        io.to(roomId).emit('playerWin', { winnerName: room.winner, message: `Kinh! ${room.winner} thắng rồi! 🎉` });
        io.to(roomId).emit('gameStateChanged', { state: 'FINISHED' });
      }
    });

    socket.on('resetGame', (roomId: string) => {
      const room = rooms.get(roomId);
      if (!room || room.hostId !== socket.id || room.state !== 'FINISHED') return;

      room.drawn.clear();
      for (const player of room.players.values()) {
        player.marked.clear();
      }
      room.state = 'PLAYING';
      room.winner = undefined;

      io.to(roomId).emit('gameReset');
      io.to(roomId).emit('roomUpdate', {
        id: roomId,
        hostId: room.hostId,
        players: Array.from(room.players.entries()).map(([id, p]) => ({ id, username: p.username })),
        state: 'PLAYING',
        drawn: [],
      });
    });

    socket.on('disconnect', () => {
      console.log(`Disconnected: ${socket.id}`);
      for (const [roomId, room] of rooms.entries()) {
        if (room.players.has(socket.id)) {
          room.players.delete(socket.id);
          if (room.players.size === 0) {
            rooms.delete(roomId);
          } else if (room.hostId === socket.id) {
            const newHost = Array.from(room.players.keys())[0];
            room.hostId = newHost;
            io.to(roomId).emit('hostTransferred', { newHostId: newHost });
          }
          io.to(roomId).emit('roomUpdate', {
            id: roomId,
            hostId: room.hostId,
            players: Array.from(room.players.entries()).map(([id, p]) => ({ id, username: p.username })),
            state: room.state,
            drawn: Array.from(room.drawn),
          });
          break;
        }
      }
    });
  });

  httpServer.listen(port, () => {
    console.log(`Server running on http://${hostname}:${port}`);
  });
});