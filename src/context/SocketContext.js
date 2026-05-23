import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

// Socket context
const SocketContext = createContext();

// SocketProvider component
export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const [unreadCounts, setUnreadCounts] = useState({});
  const { user, isAuthenticated } = useAuth();

  // Initialize socket connection
  useEffect(() => {
    if (isAuthenticated && user?.token) {
      const socketURL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
      
      const newSocket = io(socketURL, {
        auth: {
          token: user.token,
        },
        transports: ['websocket', 'polling'],
      });

      // Socket event listeners
      newSocket.on('connect', () => {
        console.log('Connected to server');
        setConnected(true);
      });

      newSocket.on('disconnect', () => {
        console.log('Disconnected from server');
        setConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setConnected(false);
      });

      // User status updates
      newSocket.on('user_status_update', (userData) => {
        setOnlineUsers(prev => {
          const existingIndex = prev.findIndex(u => u.id === userData.id);
          if (existingIndex !== -1) {
            const updated = [...prev];
            updated[existingIndex] = { ...updated[existingIndex], ...userData };
            return updated;
          } else {
            return [...prev, userData];
          }
        });
      });

      // Room events
      newSocket.on('rooms_joined', ({ rooms, onlineUsers: roomOnlineUsers }) => {
        // Update online users for specific rooms
        setOnlineUsers(prev => {
          const updatedUsers = [...prev];
          Object.values(roomOnlineUsers).forEach(users => {
            users.forEach(user => {
              const existingIndex = updatedUsers.findIndex(u => u.id === user.id);
              if (existingIndex === -1) {
                updatedUsers.push(user);
              } else {
                updatedUsers[existingIndex] = { ...updatedUsers[existingIndex], ...user };
              }
            });
          });
          return updatedUsers;
        });
      });

      newSocket.on('user_joined_room', ({ roomId, user: joinedUser }) => {
        setOnlineUsers(prev => {
          const existingIndex = prev.findIndex(u => u.id === joinedUser.id);
          if (existingIndex === -1) {
            return [...prev, joinedUser];
          } else {
            const updated = [...prev];
            updated[existingIndex] = { ...updated[existingIndex], ...joinedUser };
            return updated;
          }
        });
      });

      newSocket.on('user_left_room', ({ roomId, user: leftUser }) => {
        // Update user status to offline for this room
        setOnlineUsers(prev => 
          prev.map(u => u.id === leftUser.id ? { ...u, status: 'offline' } : u)
        );
      });

      // Message events
      newSocket.on('new_message', ({ message, mentions }) => {
        // This will be handled by the specific chat component
        // but we can update unread counts here
        if (message.room_id) {
          setUnreadCounts(prev => ({
            ...prev,
            [`room_${message.room_id}`]: (prev[`room_${message.room_id}`] || 0) + 1,
          }));
        }
      });

      // Typing indicators
      newSocket.on('user_typing', ({ roomId, conversationId, user: typingUser, isTyping }) => {
        const contextId = roomId || conversationId;
        if (!contextId) return;

        setTypingUsers(prev => {
          const currentTyping = prev[contextId] || [];
          
          if (isTyping) {
            // Add user to typing list if not already there
            if (!currentTyping.find(u => u.id === typingUser.id)) {
              return {
                ...prev,
                [contextId]: [...currentTyping, typingUser],
              };
            }
          } else {
            // Remove user from typing list
            return {
              ...prev,
              [contextId]: currentTyping.filter(u => u.id !== typingUser.id),
            };
          }
          
          return prev;
        });
      });

      // Read receipts
      newSocket.on('messages_read', ({ roomId, conversationId, userId, timestamp }) => {
        // This will be handled by the specific chat component
        console.log('Messages read:', { roomId, conversationId, userId, timestamp });
      });

      // Mention notifications
      newSocket.on('mention_notification', ({ message, mention }) => {
        // This could trigger a notification or update a badge
        console.log('Mention notification:', { message, mention });
        
        // You could integrate with a notification system here
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`${mention.displayName} mentioned you`, {
            body: message.content.substring(0, 100),
            icon: '/favicon.ico',
          });
        }
      });

      // Room members
      newSocket.on('room_members', ({ roomId, members }) => {
        // This will be handled by the specific room component
        console.log('Room members updated:', { roomId, members });
      });

      // Conversation events
      newSocket.on('conversation_joined', ({ conversationId }) => {
        console.log('Joined conversation:', conversationId);
      });

      newSocket.on('conversation_left', ({ conversationId }) => {
        console.log('Left conversation:', conversationId);
      });

      // Error handling
      newSocket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      setSocket(newSocket);

      // Request notification permission
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }

      return () => {
        newSocket.close();
      };
    } else {
      // Clean up socket when not authenticated
      if (socket) {
        socket.close();
        setSocket(null);
        setConnected(false);
        setOnlineUsers([]);
        setTypingUsers({});
        setUnreadCounts({});
      }
    }
  }, [isAuthenticated, user?.token]);

  // Socket methods
  const socketMethods = {
    // Room methods
    joinRoom: (roomId) => {
      if (socket && connected) {
        socket.emit('join_room', { roomId });
      }
    },

    leaveRoom: (roomId) => {
      if (socket && connected) {
        socket.emit('leave_room', { roomId });
      }
    },

    // Message methods
    sendMessage: (messageData) => {
      if (socket && connected) {
        socket.emit('send_message', messageData);
      }
    },

    // Typing methods
    startTyping: (roomId, conversationId) => {
      if (socket && connected) {
        socket.emit('typing_start', { roomId, conversationId });
      }
    },

    stopTyping: (roomId, conversationId) => {
      if (socket && connected) {
        socket.emit('typing_stop', { roomId, conversationId });
      }
    },

    // Read receipts
    markAsRead: (roomId, conversationId) => {
      if (socket && connected) {
        socket.emit('mark_read', { roomId, conversationId });
        
        // Clear unread count for this context
        if (roomId) {
          setUnreadCounts(prev => ({
            ...prev,
            [`room_${roomId}`]: 0,
          }));
        } else if (conversationId) {
          setUnreadCounts(prev => ({
            ...prev,
            [`conversation_${conversationId}`]: 0,
          }));
        }
      }
    },

    // Status methods
    updateStatus: (status) => {
      if (socket && connected) {
        socket.emit('update_status', { status });
      }
    },

    // Conversation methods
    joinConversation: (conversationId) => {
      if (socket && connected) {
        socket.emit('join_conversation', { conversationId });
      }
    },

    leaveConversation: (conversationId) => {
      if (socket && connected) {
        socket.emit('leave_conversation', { conversationId });
      }
    },
  };

  const value = {
    socket,
    connected,
    onlineUsers,
    typingUsers,
    unreadCounts,
    setUnreadCounts,
    ...socketMethods,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

// Custom hook to use socket context
export const useSocket = () => {
  const context = useContext(SocketContext);
  
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  
  return context;
};

export default SocketContext;
