import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Paper,
  Typography,
  IconButton,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Send as SendIcon,
  People as PeopleIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { roomsAPI, messagesAPI } from '../../services/api';
import MessageList from '../../components/Chat/MessageList';
import TypingIndicator from '../../components/Chat/TypingIndicator';

const ChatPage = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    socket, 
    connected, 
    typingUsers, 
    startTyping, 
    stopTyping, 
    markAsRead 
  } = useSocket();
  
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(true);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch room data and messages
  useEffect(() => {
    if (type === 'room' && id) {
      fetchRoomData();
      fetchMessages();
      joinRoom();
    }
    
    return () => {
      leaveRoom();
    };
  }, [type, id]);

  // Handle new messages from socket
  useEffect(() => {
    if (socket) {
      socket.on('new_message', handleNewMessage);
      socket.on('user_typing', handleTypingIndicator);
      
      return () => {
        socket.off('new_message', handleNewMessage);
        socket.off('user_typing', handleTypingIndicator);
      };
    }
  }, [socket]);

  const fetchRoomData = async () => {
    try {
      setLoading(true);
      const [roomResponse, membersResponse] = await Promise.all([
        roomsAPI.getRoom(id),
        roomsAPI.getRoomMembers(id),
      ]);
      
      if (roomResponse.success) {
        setRoom(roomResponse.data.room);
      }
      
      if (membersResponse.success) {
        setMembers(membersResponse.data.members);
      }
    } catch (error) {
      console.error('Error fetching room data:', error);
      setError('Failed to load room data');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await messagesAPI.getRoomMessages(id, 50, 0);
      if (response.success) {
        setMessages(response.data.messages);
        setHasMore(response.data.messages.length === 50);
        markAsRead(id, null);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      setError('Failed to load messages');
    }
  };

  const loadMoreMessages = async () => {
    if (!hasMore || loading) return;
    
    try {
      const oldestMessage = messages[0];
      const response = await messagesAPI.getRoomMessages(id, 20, 0, oldestMessage.created_at);
      
      if (response.success) {
        setMessages(prev => [...response.data.messages, ...prev]);
        setHasMore(response.data.messages.length === 20);
      }
    } catch (error) {
      console.error('Error loading more messages:', error);
    }
  };

  const joinRoom = () => {
    if (socket && connected) {
      socket.emit('join_room', { roomId: parseInt(id) });
    }
  };

  const leaveRoom = () => {
    if (socket && connected) {
      socket.emit('leave_room', { roomId: parseInt(id) });
    }
  };

  const handleNewMessage = ({ message }) => {
    if (message.room_id === parseInt(id)) {
      setMessages(prev => [...prev, message]);
      scrollToBottom();
      markAsRead(id, null);
    }
  };

  const handleTypingIndicator = ({ roomId, user: typingUser, isTyping }) => {
    if (roomId === parseInt(id) && typingUser.id !== user.id) {
      // Typing indicator is handled by the TypingIndicator component
      // through the typingUsers context
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sendingMessage) return;
    
    setSendingMessage(true);
    setError('');
    
    try {
      const messageData = {
        content: newMessage.trim(),
        roomId: parseInt(id),
        messageType: 'text',
      };
      
      // Send via socket for real-time delivery
      if (socket && connected) {
        socket.emit('send_message', messageData);
      } else {
        // Fallback to HTTP API
        const response = await messagesAPI.sendMessage(messageData);
        if (response.success) {
          setMessages(prev => [...prev, response.data.message]);
          scrollToBottom();
        }
      }
      
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleTypingStart = () => {
    if (socket && connected) {
      startTyping(parseInt(id), null);
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing after 3 seconds
    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  };

  const handleTypingStop = () => {
    if (socket && connected) {
      stopTyping(parseInt(id), null);
    }
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'online':
        return 'success';
      case 'away':
        return 'warning';
      case 'busy':
        return 'error';
      default:
        return 'default';
    }
  };

  const contextTypingUsers = typingUsers[id] || [];

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !room) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
        <Button variant="contained" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Paper sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton onClick={() => navigate('/dashboard')} sx={{ mr: 1 }}>
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {room?.name || 'Loading...'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {members.length} members
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              icon={<PeopleIcon fontSize="small" />}
              label={`${members.length} online`}
              size="small"
              color="primary"
            />
            <IconButton>
              <InfoIcon />
            </IconButton>
          </Box>
        </Box>
      </Paper>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Messages Area */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{
              flex: 1,
              overflow: 'auto',
              p: 2,
              backgroundColor: 'background.default',
            }}
          >
            {hasMore && (
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Button onClick={loadMoreMessages} size="small">
                  Load More Messages
                </Button>
              </Box>
            )}
            
            <MessageList messages={messages} currentUserId={user.id} />
            
            <TypingIndicator users={contextTypingUsers} />
            
            <div ref={messagesEndRef} />
          </Box>

          {/* Message Input */}
          <Paper sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
              <TextField
                fullWidth
                multiline
                maxRows={4}
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                onFocus={handleTypingStart}
                onBlur={handleTypingStop}
                disabled={!connected}
                sx={{ '& .MuiOutlinedInput-root': { alignItems: 'flex-end' } }}
              />
              <Button
                variant="contained"
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || sendingMessage || !connected}
                endIcon={<SendIcon />}
              >
                {sendingMessage ? 'Sending...' : 'Send'}
              </Button>
            </Box>
            
            {!connected && (
              <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                Disconnected from server. Messages may not send in real-time.
              </Typography>
            )}
          </Paper>
        </Box>

        {/* Sidebar */}
        <Box sx={{ width: 300, borderLeft: 1, borderColor: 'divider' }}>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h6">Members</Typography>
          </Box>
          
          <Box sx={{ overflow: 'auto', height: 'calc(100% - 64px)' }}>
            <List dense>
              {members.map((member) => (
                <ListItem key={member.id}>
                  <ListItemAvatar>
                    <Avatar
                      src={member.avatar_url}
                      sx={{ width: 32, height: 32 }}
                    >
                      {member.display_name?.charAt(0)?.toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={member.display_name}
                    secondary={
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: `${getStatusColor(member.status)}.main`,
                            mr: 1,
                          }}
                        />
                        <Typography variant="caption">
                          {member.status}
                        </Typography>
                      </Box>
                    }
                  />
                  {member.role === 'admin' && (
                    <Chip label="Admin" size="small" color="primary" />
                  )}
                </ListItem>
              ))}
            </List>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default ChatPage;
