// src/lib/socket.ts
import { io, Socket } from 'socket.io-client';
import { useEffect, useState } from 'react';

let socketInstance: Socket | null = null;

export function getSocket(): Socket | null {
  // Chỉ tạo socket ở client-side
  if (typeof window === 'undefined') return null;

  if (!socketInstance) {
    socketInstance = io('/', {
      path: '/api/socket',
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      timeout: 20000,
      autoConnect: true,
      transports: ['websocket', 'polling'],
      forceNew: false,
    });

    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance?.id);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    socketInstance.on('connect_error', (err) => {
      console.error('Connect error:', err.message);
    });

    // Ping thủ công mỗi 30s để giữ kết nối
    const pingInterval = setInterval(() => {
      if (socketInstance && socketInstance.connected) {
        socketInstance.emit('ping');
      }
    }, 30000);

    // Cleanup khi browser unload
    window.addEventListener('beforeunload', () => {
      clearInterval(pingInterval);
      socketInstance?.disconnect();
    });
  }

  return socketInstance;
}

export function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    // Chỉ chạy ở client
    const sock = getSocket();
    if (sock) {
      setSocket(sock);
    }

    return () => {
      // Không disconnect để giữ socket sống
    };
  }, []);

  return socket;
}