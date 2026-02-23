'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getSocket } from '@/lib/socket';

export default function Home() {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const [socketReady, setSocketReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const sock = getSocket();
    if (sock) {
      setSocketReady(true);
    }

    // Pháo hoa rơi nhẹ nhàng liên tục (Tết vibe)
    const fireConfetti = () => {
      confetti({
        particleCount: 5,
        angle: 90,
        spread: 45,
        origin: { x: Math.random(), y: -0.1 },
        colors: ['#ff0000', '#ffd700', '#ff69b4', '#00ff7f', '#ff1493'],
        ticks: 200,
        gravity: 0.3,
        drift: Math.random() * 0.5 - 0.25,
      });
    };

    const interval = setInterval(fireConfetti, 800); // rơi pháo hoa mỗi 0.8s

    return () => clearInterval(interval);
  }, []);

  if (!socketReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-red-950 to-amber-950">
        <div className="text-center text-yellow-300 text-2xl md:text-3xl animate-pulse">
          Đang kết nối... <br />
          <span className="text-lg mt-4 block">Vui lòng chờ chút nha!</span>
        </div>
      </div>
    );
  }

  const socket = getSocket()!;

  const createRoom = () => {
    if (!username.trim()) return alert('Vui lòng nhập tên của bạn!');
    localStorage.setItem('loto_username', username.trim());
    socket.emit('createRoom', { username: username.trim() }, (res: any) => {
      if (res.success) {
        // Pháo hoa lớn khi tạo phòng
        confetti({
          particleCount: 300,
          spread: 120,
          origin: { y: 0.6 },
          colors: ['#ff0000', '#ffd700', '#ff6b6b', '#00ff00', '#ff1493'],
        });
        router.push(`/room/${res.roomId}`);
      } else {
        setError(res.message || 'Không tạo được phòng');
      }
    });
  };

  const joinRoom = () => {
    if (!username.trim()) return alert('Vui lòng nhập tên của bạn!');
    if (!roomId.trim()) return;
    const code = roomId.trim().toUpperCase();
    localStorage.setItem('loto_username', username.trim());
    socket.emit('joinRoom', { roomId: code, username: username.trim() }, (res: any) => {
      if (res.success) {
        confetti({ particleCount: 150, spread: 80 });
        router.push(`/room/${code}`);
      } else {
        setError(res.message || 'Không join được');
      }
    });
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-red-900 via-red-600 to-amber-800 flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
      {/* Pháo hoa rơi chậm + con ngựa chạy nhẹ */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Con ngựa chạy ngang màn hình */}
        <motion.div
          className="absolute text-6xl md:text-8xl"
          initial={{ x: '-100%', y: '60%' }}
          animate={{ x: '100%' }}
          transition={{
            duration: 15,
            repeat: Infinity,
            repeatType: 'loop',
            ease: 'linear',
          }}
        >
          🐎✨
        </motion.div>

        {/* Lồng đèn nhấp nháy */}
        <motion.div
          className="absolute top-10 left-10 text-7xl md:text-9xl"
          animate={{ opacity: [0.6, 1, 0.6], scale: [1, 1.1, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          🪔
        </motion.div>

        {/* Hoa mai bay */}
        <motion.div
          className="absolute bottom-20 right-10 text-6xl md:text-8xl"
          animate={{ y: [0, -30, 0], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          🌸
        </motion.div>

        {/* Cam Tết */}
        <motion.div
          className="absolute top-1/3 right-1/4 text-6xl md:text-8xl"
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        >
          🍊
        </motion.div>
      </div>

      {/* Tiêu đề Tết */}
      <motion.h1
        initial={{ opacity: 0, y: -80 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, type: 'spring', stiffness: 100 }}
        className="text-4xl md:text-6xl font-extrabold text-yellow-300 drop-shadow-2xl mb-4 text-center z-10"
      >
        CHÚC MỪNG XUÂN 2026
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 1 }}
        className="text-lg md:text-2xl text-red-200 font-semibold mb-6 md:mb-10 z-10"
      >
        NĂM CON NGỰA VÀNG – PHÁT TÀI PHÁT LỘC!
      </motion.p>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="w-full max-w-md md:max-w-lg lg:max-w-xl z-10"
      >
        <Card className="bg-linear-to-br from-red-50/85 to-yellow-50/80 border-4 border-yellow-400 shadow-2xl rounded-3xl backdrop-blur-sm overflow-hidden">
          <CardHeader className="text-center bg-red-900 text-yellow-200 py-6 md:py-8">
            <CardTitle className="text-3xl md:text-5xl font-bold drop-shadow-xl">LÔ TÔ XUÂN TẾT 2026</CardTitle>
            <p className="text-base md:text-xl mt-3 md:mt-4 opacity-90">Rước lộc – Phát tài – Vui xuân đoàn viên!</p>
          </CardHeader>

          <CardContent className="p-6 md:p-10 space-y-6 md:space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
              {/* Tạo phòng */}
              <motion.div
                whileHover={{ scale: 1.03 }}
                transition={{ type: 'spring', stiffness: 400 }}
                className="space-y-5 bg-white/40 p-5 md:p-6 rounded-2xl backdrop-blur-md border border-yellow-300 shadow-md"
              >
                <Input
                  placeholder="Nhập tên bạn bè gọi (ví dụ: Erp1)"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="text-center text-xs md:text-lg h-12 md:h-16 border-2 border-yellow-500 focus:border-yellow-600 bg-white/90 rounded-xl"
                />

                <Button
                  onClick={createRoom}
                  size="lg"
                  className="w-full text-xs md:text-lg cursor-pointer  py-6 md:py-8 bg-linear-to-r from-yellow-500 to-amber-400 hover:from-yellow-600 hover:to-amber-500 text-red-950 font-bold shadow-lg border-2 border-red-700"
                >
                  TẠO PHÒNG XUÂN
                </Button>
              </motion.div>

              {/* Tham gia phòng */}
              <motion.div
                whileHover={{ scale: 1.03 }}
                transition={{ type: 'spring', stiffness: 400 }}
                className="space-y-5 bg-white/40 p-5 md:p-6 rounded-2xl backdrop-blur-md border border-yellow-300 shadow-md"
              >
                <Input
                  placeholder="Mã phòng (ví dụ: NGUA2026)"
                  value={roomId}
                  onChange={e => setRoomId(e.target.value.toUpperCase())}
                  className="text-center text-xs md:text-lg h-12 md:h-16 border-2 border-yellow-500 focus:border-yellow-600 bg-white/90 rounded-xl"
                  maxLength={8}
                />

                <Button
                  onClick={joinRoom}
                  size="lg"
                  variant="outline"
                  className="w-full text-xs md:text-lg cursor-pointer py-6 md:py-8 border-2 border-yellow-500 text-yellow-900 hover:bg-yellow-100 font-bold"
                >
                  VÀO PHÒNG CHƠI
                </Button>
              </motion.div>
            </div>

            {error && <p className="text-red-300 text-center font-medium bg-red-950/40 p-5 rounded-xl text-lg md:text-xl">{error}</p>}
          </CardContent>
        </Card>
      </motion.div>

      {/* Chữ chúc Tết dưới cùng */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 1.8 }}
        className="mt-10 md:mt-16 text-lg md:text-2xl font-bold text-yellow-300 drop-shadow-2xl z-10"
      >
        PHÚC – LỘC – THỌ – TÀI – LỘC – XUÂN VẠN PHÚC
      </motion.div>
    </div>
  );
}