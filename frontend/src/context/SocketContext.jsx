// ==================== SOCKET CONTEXT — KET NOI WEBSOCKET TU FRONTEND ====================
// File nay quan ly ket noi Socket.IO giua browser va backend server.
// Duoc wrap quanh toan bo App trong main.jsx → moi component deu co the dung useSocket().
//
// Luong ket noi:
//   1. User dang nhap → AuthContext set isLoggedIn = true
//   2. useEffect detect → lay JWT token tu localStorage
//   3. Tao ket noi: io(SOCKET_URL, { auth: { token } })
//   4. Backend nhan token → verify JWT (server.js middleware) → cho vao room "user:<id>"
//   5. Ket noi thanh cong → connected = true
//   6. User dang xuat → disconnect socket, don dep
//
// Cach dung trong component:
//   const { on, emit, connected } = useSocket();
//   useEffect(() => {
//     return on('new_message', (msg) => { /* xu ly tin nhan */ });
//   }, [on]);

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

// SOCKET_URL = dia chi backend KHONG co "/api"
// Vi du: VITE_API_URL = "https://cookingblog-bh5r.onrender.com/api"
//   → SOCKET_URL = "https://cookingblog-bh5r.onrender.com" (bo "/api")
// Socket.IO se ket noi WebSocket toi URL nay
const API_URL = import.meta.env.VITE_API_URL || '';
const SOCKET_URL = API_URL.replace('/api', '') || window.location.origin;

export function SocketProvider({ children }) {
  const { user, isLoggedIn } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef(new Map());

  useEffect(() => {
    // Neu user dang xuat → ngat ket noi socket
    if (!isLoggedIn) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setConnected(false);
      }
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    // Tao ket noi Socket.IO toi backend
    // auth: { token } → gui JWT trong handshake de backend xac thuc
    // transports: uu tien WebSocket, fallback sang polling neu can
    // reconnection: tu dong ket noi lai neu mat ket noi (toi da 5 lan, cach 3 giay)
    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socketRef.current = socket;

    // Cleanup: ngat ket noi khi component unmount hoac user thay doi
    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isLoggedIn, user?.id]);

  // Ham on(): dang ky lang nghe event tu server.
  // Tra ve ham cleanup de component goi khi unmount (dung trong useEffect return).
  // Vi du: on('new_message', callback) → lang nghe tin nhan moi
  //         on('new_notification', callback) → lang nghe thong bao moi
  const on = (event, callback) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(event, callback);
    return () => socket.off(event, callback);
  };

  // Ham emit(): gui event tu frontend len server (hien chua dung, de mo rong sau)
  const emit = (event, data) => {
    socketRef.current?.emit(event, data);
  };

  // Cung cap on, emit, connected cho toan bo app qua Context
  return (
    <SocketContext.Provider value={{ on, emit, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
