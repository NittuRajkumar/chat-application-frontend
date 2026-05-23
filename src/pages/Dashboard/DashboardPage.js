import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Chat as ChatIcon,
  People as PeopleIcon,
  Circle as CircleIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { roomsAPI, authAPI } from '../../services/api';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { onlineUsers } = useSocket();
  
  const [rooms, setRooms] = useState([]);
  const [allRooms, setAllRooms] = useState([]);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [roomFormData, setRoomFormData] = useState({
    name: '',
    description: '',
    isPrivate: false,
    maxMembers: 100,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch user rooms and all rooms
  useEffect(() => {
    fetchUserRooms();
    fetchAllRooms();
  }, []);

  const fetchUserRooms = async () => {
    try {
      const response = await roomsAPI.getUserRooms(20, 0);
      if (response.success) {
        setRooms(response.data.rooms);
      }
    } catch (error) {
      console.error('Error fetching user rooms:', error);
    }
  };

  const fetchAllRooms = async () => {
    try {
      const response = await roomsAPI.getAllRooms(10, 0);
      if (response.success) {
        setAllRooms(response.data.rooms);
      }
    } catch (error) {
      console.error('Error fetching all rooms:', error);
    }
  };

  const handleCreateRoom = () => {
    setCreateRoomOpen(true);
    setError('');
  };

  const handleRoomFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setRoomFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const validateRoomForm = () => {
    if (!roomFormData.name.trim()) {
      setError('Room name is required');
      return false;
    }
    if (roomFormData.name.length < 3) {
      setError('Room name must be at least 3 characters');
      return false;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(roomFormData.name)) {
      setError('Room name can only contain letters, numbers, hyphens, and underscores');
      return false;
    }
    if (roomFormData.maxMembers < 2 || roomFormData.maxMembers > 1000) {
      setError('Max members must be between 2 and 1000');
      return false;
    }
    return true;
  };

  const handleCreateRoomSubmit = async () => {
    if (!validateRoomForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await roomsAPI.createRoom(roomFormData);
      if (response.success) {
        setCreateRoomOpen(false);
        setRoomFormData({
          name: '',
          description: '',
          isPrivate: false,
          maxMembers: 100,
        });
        fetchUserRooms();
        fetchAllRooms();
        navigate(`/chat/room/${response.data.room.id}`);
      } else {
        setError(response.message || 'Failed to create room');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomId) => {
    try {
      const response = await roomsAPI.joinRoom(roomId);
      if (response.success) {
        fetchUserRooms();
        fetchAllRooms();
        navigate(`/chat/room/${roomId}`);
      }
    } catch (error) {
      console.error('Error joining room:', error);
    }
  };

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

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Dashboard
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateRoom}
        >
          Create Room
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* User's Rooms */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <ChatIcon sx={{ mr: 1 }} />
                Your Rooms
              </Typography>
              
              {rooms.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                    You haven't joined any rooms yet
                  </Typography>
                  <Button variant="outlined" onClick={handleCreateRoom}>
                    Create Your First Room
                  </Button>
                </Box>
              ) : (
                <List>
                  {rooms.map((room) => (
                    <ListItem
                      key={room.id}
                      sx={{
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        mb: 1,
                        '&:hover': {
                          backgroundColor: 'action.hover',
                        },
                      }}
                      button
                      onClick={() => navigate(`/chat/room/${room.id}`)}
                    >
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                              {room.name}
                            </Typography>
                            {room.unread_count > 0 && (
                              <Chip
                                label={room.unread_count}
                                size="small"
                                color="primary"
                              />
                            )}
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary">
                              {room.description || 'No description'}
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                              <PeopleIcon fontSize="small" />
                              <Typography variant="caption">
                                {room.member_count} members
                              </Typography>
                              <Chip
                                label={room.role}
                                size="small"
                                variant="outlined"
                                color={room.role === 'admin' ? 'primary' : 'default'}
                              />
                            </Box>
                          </Box>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Online Users */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <PeopleIcon sx={{ mr: 1 }} />
                Online Users ({onlineUsers.filter(u => u.status === 'online').length})
              </Typography>
              
              {onlineUsers.filter(u => u.status === 'online').length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No users are currently online
                </Typography>
              ) : (
                <List dense>
                  {onlineUsers
                    .filter(u => u.status === 'online')
                    .slice(0, 10)
                    .map((onlineUser) => (
                      <ListItem key={onlineUser.id}>
                        <ListItemAvatar>
                          <Avatar
                            src={onlineUser.avatar_url}
                            sx={{ width: 32, height: 32 }}
                          >
                            {onlineUser.display_name?.charAt(0)?.toUpperCase()}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={onlineUser.display_name}
                          secondary={
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <CircleIcon
                                sx={{
                                  fontSize: 8,
                                  color: `${getStatusColor(onlineUser.status)}.main`,
                                  mr: 0.5,
                                }}
                              />
                              <Typography variant="caption">
                                {onlineUser.status}
                              </Typography>
                            </Box>
                          }
                        />
                        <Tooltip title="Start conversation">
                          <IconButton size="small">
                            <ChatIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ListItem>
                    ))}
                </List>
              )}
            </CardContent>
          </Card>

          {/* Available Rooms */}
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Available Rooms
              </Typography>
              
              {allRooms.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No public rooms available
                </Typography>
              ) : (
                <List dense>
                  {allRooms
                    .filter(room => !rooms.find(userRoom => userRoom.id === room.id))
                    .slice(0, 5)
                    .map((room) => (
                      <ListItem key={room.id}>
                        <ListItemText
                          primary={room.name}
                          secondary={`${room.member_count} members`}
                        />
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleJoinRoom(room.id)}
                        >
                          Join
                        </Button>
                      </ListItem>
                    ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Create Room Dialog */}
      <Dialog open={createRoomOpen} onClose={() => setCreateRoomOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Room</DialogTitle>
        <DialogContent>
          {error && (
            <Typography color="error" sx={{ mb: 2 }}>
              {error}
            </Typography>
          )}
          
          <TextField
            autoFocus
            margin="dense"
            label="Room Name"
            name="name"
            value={roomFormData.name}
            onChange={handleRoomFormChange}
            fullWidth
            variant="outlined"
            helperText="3-50 characters, letters, numbers, hyphens, and underscores only"
          />
          
          <TextField
            margin="dense"
            label="Description"
            name="description"
            value={roomFormData.description}
            onChange={handleRoomFormChange}
            fullWidth
            variant="outlined"
            multiline
            rows={3}
            helperText="Optional (max 500 characters)"
          />
          
          <TextField
            margin="dense"
            label="Maximum Members"
            name="maxMembers"
            type="number"
            value={roomFormData.maxMembers}
            onChange={handleRoomFormChange}
            fullWidth
            variant="outlined"
            inputProps={{ min: 2, max: 1000 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateRoomOpen(false)}>Cancel</Button>
          <Button
            onClick={handleCreateRoomSubmit}
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create Room'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DashboardPage;
