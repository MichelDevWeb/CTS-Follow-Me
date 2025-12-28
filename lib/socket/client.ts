'use client';

import { io, Socket } from 'socket.io-client';
import type { Incident, TrafficUpdate, SocketEvents } from '@/types';

let socket: Socket | null = null;

type EventCallback<K extends keyof SocketEvents> = (data: SocketEvents[K]) => void;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000', {
      path: '/api/socket',
      transports: ['websocket', 'polling'],
      autoConnect: false,
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });
  }

  return socket;
}

export function connectSocket(): void {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
  }
}

export function subscribeToTrafficUpdates(callback: EventCallback<'traffic:update'>): () => void {
  const s = getSocket();
  s.on('traffic:update', callback);
  return () => s.off('traffic:update', callback);
}

export function subscribeToIncidents(callbacks: {
  onNew?: EventCallback<'incident:new'>;
  onUpdate?: EventCallback<'incident:update'>;
  onResolved?: EventCallback<'incident:resolved'>;
}): () => void {
  const s = getSocket();

  if (callbacks.onNew) s.on('incident:new', callbacks.onNew);
  if (callbacks.onUpdate) s.on('incident:update', callbacks.onUpdate);
  if (callbacks.onResolved) s.on('incident:resolved', callbacks.onResolved);

  return () => {
    if (callbacks.onNew) s.off('incident:new', callbacks.onNew);
    if (callbacks.onUpdate) s.off('incident:update', callbacks.onUpdate);
    if (callbacks.onResolved) s.off('incident:resolved', callbacks.onResolved);
  };
}

export function subscribeToReroute(
  callback: EventCallback<'route:reroute'>
): () => void {
  const s = getSocket();
  s.on('route:reroute', callback);
  return () => s.off('route:reroute', callback);
}

export function emitLocationUpdate(location: { lat: number; lng: number }): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('location:update', location);
  }
}

export function joinRouteRoom(routeId: string): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('route:join', { routeId });
  }
}

export function leaveRouteRoom(routeId: string): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('route:leave', { routeId });
  }
}

// React hook for socket connection
import { useEffect, useState } from 'react';

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    connectSocket();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  return { isConnected, socket: getSocket() };
}

export function useTrafficUpdates(callback: EventCallback<'traffic:update'>) {
  useEffect(() => {
    connectSocket();
    const unsubscribe = subscribeToTrafficUpdates(callback);
    return unsubscribe;
  }, [callback]);
}

export function useIncidentUpdates(callbacks: {
  onNew?: EventCallback<'incident:new'>;
  onUpdate?: EventCallback<'incident:update'>;
  onResolved?: EventCallback<'incident:resolved'>;
}) {
  const { onNew, onUpdate, onResolved } = callbacks;
  
  useEffect(() => {
    connectSocket();
    const unsubscribe = subscribeToIncidents({ onNew, onUpdate, onResolved });
    return unsubscribe;
  }, [onNew, onUpdate, onResolved]);
}

