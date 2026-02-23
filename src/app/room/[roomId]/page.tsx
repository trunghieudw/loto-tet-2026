'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useSocket } from '@/lib/socket';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

type Board = (number | null)[];

export default function RoomGame() {
  const { roomId } = useParams<{ roomId: string }>();
  const socket = useSocket();

  const [isHost, setIsHost] = useState(false);
  const [state, setState] = useState<'WAITING' | 'PLAYING' | 'FINISHED'>('WAITING');
  const [drawn, setDrawn] = useState<number[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [currentSpinNum, setCurrentSpinNum] = useState<number | null>(null);
  const [myBoard, setMyBoard] = useState<Board | null>(null);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [players, setPlayers] = useState<{ id: string; username: string }[]>([]);
  const [winner, setWinner] = useState<string | null>(null);
  const [lastDrawn, setLastDrawn] = useState<number | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('roomUpdate', (data: any) => {
      console.log('roomUpdate:', data);
      setIsHost(data.hostId === socket.id);
      setPlayers(Array.isArray(data.players) ? data.players : []);
      setState(data.state || 'WAITING');

      const receivedDrawn = Array.isArray(data.drawn)
        ? data.drawn.filter((n: any) => typeof n === 'number')
        : [];
      setDrawn(receivedDrawn);
    });

    socket.on('yourBoard', (board: Board) => {
      console.log('yourBoard:', board);
      setMyBoard(board);
    });

    socket.on('spinStart', () => {
      setSpinning(true);
      const interval = setInterval(() => {
        setCurrentSpinNum(Math.floor(Math.random() * 90) + 1);
      }, 100);
      setTimeout(() => clearInterval(interval), 2400);
    });

    socket.on('numberDrawn', (num: number) => {
      setSpinning(false);
      setCurrentSpinNum(null);
      setDrawn(prev => prev.includes(num) ? prev : [...prev, num]);
      setLastDrawn(num);
      confetti({ particleCount: 80, spread: 70 });
    });

    socket.on('playerWin', ({ winnerName }: any) => {
      setWinner(winnerName);
      confetti({ particleCount: 300, spread: 100 });
    });

    socket.on('gameStateChanged', ({ state }: any) => {
      setState(state);
    });

    socket.on('gameReset', () => {
      setDrawn([]);
      setMarked(new Set());
      setWinner(null);
      setState('PLAYING');
      setLastDrawn(null);
    });

    // Không emit joinRoom ở đây nữa, vì createRoom đã join rồi
    // Chỉ emit nếu cần (trường hợp refresh trang phòng)

    const timeout = setTimeout(() => {
      if (!myBoard) {
        console.log('Requesting yourBoard again...');
        socket.emit('requestBoard', roomId);
      }
    }, 2000);

    return () => {
      socket.off('roomUpdate');
      socket.off('yourBoard');
      socket.off('spinStart');
      socket.off('numberDrawn');
      socket.off('playerWin');
      socket.off('gameStateChanged');
      socket.off('gameReset');
      clearTimeout(timeout);
    };
  }, [socket, roomId, myBoard]);

  const handleMark = (num: number | null) => {
    if (num === null || marked.has(num) || state !== 'PLAYING') return;
    if (!drawn.includes(num)) return alert('Số chưa được quay!');
    const newMarked = new Set([...marked, num]);
    setMarked(newMarked);
    socket?.emit('markNumber', { roomId, number: num });
  };

  const handleDraw = () => socket?.emit('drawNumber', roomId);

  const handleStart = () => socket?.emit('startGame', roomId);

  const handleReset = () => socket?.emit('resetGame', roomId);

  return (
    <div className="min-h-screen bg-linear-to-br from-red-950 via-red-800 to-amber-950 py-10 px-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-25 pointer-events-none">
        <div className="absolute top-20 left-20 text-10xl animate-pulse">🪔</div>
        <div className="absolute bottom-32 right-32 text-11xl animate-bounce">🐎</div>
      </div>

      <div className="max-w-7xl mx-auto space-y-10 relative z-10">
        <Card className="bg-linear-to-r from-red-900 to-red-800 text-yellow-200 border-4 border-yellow-500 shadow-2xl rounded-3xl">
          <CardHeader className="text-center">
            <CardTitle className="text-5xl font-bold drop-shadow-2xl">LÔ TÔ TẾT NGỌC RỒNG 2026</CardTitle>
            <p className="text-2xl mt-3">
              Phòng: <Badge className="text-xl bg-yellow-500/30 border-yellow-400">{roomId}</Badge>
              {isHost && <Badge className="ml-4 bg-purple-600 text-white">Bạn là chủ phòng</Badge>}
            </p>
          </CardHeader>
          <CardContent className="text-center space-y-4 text-xl">
            <p>Trạng thái: <Badge className={cn("text-lg px-6 py-2", state === 'PLAYING' ? "bg-green-600" : state === 'FINISHED' ? "bg-purple-600" : "bg-blue-600")}>{state}</Badge></p>
            <p>Người chơi: <strong>{players.length}</strong></p>
            {winner && <Alert className="bg-green-900/80 border-green-400 text-green-200 text-2xl font-bold animate-pulse">🏆 {winner} thắng rồi! 🎉</Alert>}
          </CardContent>
        </Card>

        {isHost && (
          <div className="text-center space-x-4">
            {state === 'WAITING' && (
              <Button onClick={handleStart} size="lg" className="text-2xl py-8 px-16 bg-linear-to-r from-green-600 to-emerald-500 hover:from-green-700 text-white font-bold shadow-xl">
                BẮT ĐẦU CHƠI
              </Button>
            )}
            {state === 'PLAYING' && (
              <Button onClick={handleDraw} disabled={spinning} size="lg" className="text-3xl py-10 px-20 bg-linear-to-r from-yellow-500 to-amber-400 hover:from-yellow-600 text-red-950 font-bold shadow-2xl border-4 border-red-700 animate-pulse">
                {spinning ? 'ĐANG QUAY...' : 'QUAY SỐ NGAY!'}
              </Button>
            )}
            {state === 'FINISHED' && (
              <Button onClick={handleReset} size="lg" className="text-2xl py-8 px-16 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 text-white font-bold shadow-xl">
                CHƠI LẠI
              </Button>
            )}
          </div>
        )}

        <Card className="bg-red-950/70 border-yellow-600/60 backdrop-blur-md">
          <CardHeader><CardTitle className="text-yellow-300 text-3xl">Số đã rước lộc</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 justify-center min-h-25 items-center">
              {spinning && currentSpinNum !== null ? (
                <motion.div
                  animate={{ scale: [1, 1.5, 1], rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 0.15, repeat: Infinity }}
                  className="w-28 h-28 rounded-2xl bg-red-600 text-white font-bold text-6xl flex items-center justify-center border-4 border-yellow-400 shadow-2xl animate-pulse"
                >
                  {currentSpinNum.toString().padStart(2, '0')}
                </motion.div>
              ) : drawn.length > 0 ? (
                drawn.map(n => (
                  <motion.div
                    key={n}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={cn(
                      "w-20 h-20 rounded-2xl font-bold text-4xl flex items-center justify-center border-4 border-red-700 shadow-2xl transition-all",
                      n === lastDrawn ? "bg-red-500 text-white animate-bounce ring-4 ring-red-300 scale-110" : "bg-linear-to-br from-yellow-400 to-amber-300 text-red-950"
                    )}
                  >
                    {n.toString().padStart(2, '0')}
                  </motion.div>
                ))
              ) : (
                <p className="text-yellow-200/70 text-xl italic">Chưa có số nào được quay...</p>
              )}
            </div>
          </CardContent>
        </Card>

        {myBoard ? (
          <Card className="bg-linear-to-br from-amber-50 to-yellow-50 border-8 border-red-900 shadow-2xl p-6 max-w-6xl mx-auto relative overflow-hidden">
            <div className="absolute inset-0 opacity-25 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/old-paper.png')] bg-repeat" />
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-5xl font-serif text-red-950 drop-shadow-2xl">BẢNG LÔ TÔ 9x9 PHÚ QUÝ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-9 gap-2 text-center">
                {myBoard.map((num, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: num !== null && drawn.includes(num ?? 0) ? 1.15 : 1 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => handleMark(num)}
                    disabled={num === null || !drawn.includes(num ?? 0) || state !== 'PLAYING'}
                    className={cn(
                      "aspect-square rounded-lg font-serif text-4xl font-bold border-2 shadow-md flex items-center justify-center transition-all duration-200",
                      num === null
                        ? "bg-transparent border-transparent cursor-default"
                        : marked.has(num)
                          ? "bg-linear-to-br from-green-600 to-emerald-500 text-white border-green-700 animate-pulse ring-4 ring-green-400/50 shadow-green-500/50"
                          : drawn.includes(num)
                            ? "bg-white/90 text-gray-600 cursor-not-allowed border-gray-400"//"bg-linear-to-br from-yellow-300 to-amber-200 text-red-950 border-yellow-700 hover:shadow-yellow-400/60 hover:border-yellow-500"
                            : "bg-white/90 text-gray-600 cursor-not-allowed border-gray-400"
                    )}
                  >
                    {num !== null ? num.toString().padStart(2, '0') : ''}
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <p className="text-center text-yellow-200 text-2xl animate-pulse">Đang tải bảng lô tô của bạn...</p>
        )}
      </div>
    </div>
  );
}