import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [lastMessage, setLastMessage] = useState(null);

  useEffect(() => {
    // We assume backend runs on localhost:5000 if not specified
    const newSocket = io(import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace('/api', '') : 'http://localhost:5000');
    
    setSocket(newSocket);

    // Global listeners for real-time events
    newSocket.on('appointment_booked', (data) => {
      setLastMessage({ type: 'booked', data });
    });

    newSocket.on('appointment_cancelled', (data) => {
      setLastMessage({ type: 'cancelled', data });
    });

    newSocket.on('waitlist_joined', (data) => {
      setLastMessage({ type: 'waitlist', data });
    });

    newSocket.on('appointment_auto_booked', (data) => {
      setLastMessage({ type: 'auto_booked', data });
    });

    return () => newSocket.close();
  }, []);

  return (
    <SocketContext.Provider value={{ socket, lastMessage }}>
      {children}
    </SocketContext.Provider>
  );
};
