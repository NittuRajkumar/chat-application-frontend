import React, { useState, useEffect } from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Badge,
  IconButton,
  Tooltip,
  Divider,
  Collapse,
} from '@mui/material';
import {
  Dashboard,
  Chat,
  People,
  Add,
  ExpandLess,
  ExpandMore,
  Forum,
  Circle,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { roomsAPI } from '../../services/api';

const drawerWidth = 280;

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { onlineUsers, unreadCounts, connected } = useSocket();
  const [roomsOpen, setRoomsOpen] = useState(true);
  const [userRooms, setUserRooms] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch user rooms
  const fetchUserRooms = async () => {
    try {
      setLoading(true);
      const response = await roomsAPI.getUserRooms(20, 0);
      
      if (response.success) {
        setUserRooms(response.data.rooms);
      }
    } catch (error) {
      console.error('Error fetching user rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserRooms();
    }
  }, [user]);

  const menuItems = [
    {
      text: 'Dashboard',
      icon: <Dashboard />,
      path: '/dashboard',
      badge: 0,
    },
    {
      text: 'Online Users',
      icon: <People />,
      path: '/dashboard',
      badge: onlineUsers.filter(u => u.status === 'online').length,
    },
  ];

  const handleNavigation = (path) => {
    navigate(path);
  };

  const handleCreateRoom = () => {
    navigate('/dashboard?action=create');
  };

  const handleRoomClick = (roomId) => {
    navigate(`/chat/room/${roomId}`);
  };

  const getUnreadCount = (roomId) => {
    return unreadCounts[`room_${roomId}`] || 0;
  };

  const getRoomStatusColor = (status) => {
    switch (status) {
      case 'online':
        return 'success.main';
      case 'away':
        return 'warning.main';
      case 'busy':
        return 'error.main';
      default:
        return 'grey.500';
    }
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'divider',
        },
      }}
    >
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" component="div" sx={{ fontWeight: 600 }}>
          Chat App
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {connected ? 'Connected' : 'Disconnected'}
        </Typography>
      </Box>

      <Box sx={{ flex: 1, overflow: 'auto' }}>
        <List sx={{ p: 1 }}>
          {menuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                selected={location.pathname === item.path}
                sx={{
                  borderRadius: 1,
                  mb: 0.5,
                  '&.Mui-selected': {
                    backgroundColor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': {
                      backgroundColor: 'primary.dark',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ color: 'inherit' }}>
                  {item.badge > 0 ? (
                    <Badge badgeContent={item.badge} color="error">
                      {item.icon}
                    </Badge>
                  ) : (
                    item.icon
                  )}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        <Divider sx={{ mx: 2, my: 1 }} />

        {/* Rooms Section */}
        <Box sx={{ px: 2, py: 1 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 1,
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Rooms
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Tooltip title="Create Room">
                <IconButton size="small" onClick={handleCreateRoom}>
                  <Add fontSize="small" />
                </IconButton>
              </Tooltip>
              <IconButton size="small" onClick={() => setRoomsOpen(!roomsOpen)}>
                {roomsOpen ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
              </IconButton>
            </Box>
          </Box>

          <Collapse in={roomsOpen} timeout="auto" unmountOnExit>
            <List sx={{ p: 0 }}>
              {loading ? (
                <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 1 }}>
                  Loading rooms...
                </Typography>
              ) : userRooms.length === 0 ? (
                <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 1 }}>
                  No rooms yet. Create your first room!
                </Typography>
              ) : (
                userRooms.map((room) => (
                  <ListItem key={room.id} disablePadding sx={{ mb: 0.5 }}>
                    <ListItemButton
                      onClick={() => handleRoomClick(room.id)}
                      selected={location.pathname.includes(`/chat/room/${room.id}`)}
                      sx={{
                        borderRadius: 1,
                        '&.Mui-selected': {
                          backgroundColor: 'primary.main',
                          color: 'primary.contrastText',
                          '&:hover': {
                            backgroundColor: 'primary.dark',
                          },
                        },
                      }}
                    >
                      <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}>
                        <Badge
                          badgeContent={getUnreadCount(room.id)}
                          color="error"
                          overlap="circular"
                        >
                          <Forum fontSize="small" />
                        </Badge>
                      </ListItemIcon>
                      <ListItemText
                        primary={room.name}
                        primaryTypographyProps={{
                          fontSize: '0.875rem',
                          fontWeight: location.pathname.includes(`/chat/room/${room.id}`) ? 600 : 400,
                        }}
                        secondary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Typography variant="caption" color="inherit">
                              {room.member_count} members
                            </Typography>
                            {room.unread_count > 0 && (
                              <Badge
                                badgeContent={room.unread_count}
                                color="error"
                                sx={{
                                  '& .MuiBadge-badge': {
                                    fontSize: '0.6rem',
                                    height: 16,
                                    minWidth: 16,
                                  },
                                }}
                              />
                            )}
                          </Box>
                        }
                        secondaryTypographyProps={{
                          fontSize: '0.75rem',
                          color: 'inherit',
                        }}
                      />
                    </ListItemButton>
                  </ListItem>
                ))
              )}
            </List>
          </Collapse>
        </Box>

        <Divider sx={{ mx: 2, my: 1 }} />

        {/* Online Users */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Online Users
          </Typography>
          <List sx={{ p: 0 }}>
            {onlineUsers.filter(u => u.status === 'online').length === 0 ? (
              <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 1 }}>
                No users online
              </Typography>
            ) : (
              onlineUsers
                .filter(u => u.status === 'online')
                .slice(0, 5) // Show only first 5 online users
                .map((onlineUser) => (
                  <ListItem key={onlineUser.id} disablePadding sx={{ mb: 0.5 }}>
                    <ListItemButton
                      sx={{ borderRadius: 1, py: 0.5 }}
                      onClick={() => {
                        // Navigate to private conversation or create one
                        // This will be implemented when we add private messaging
                        console.log('Start conversation with:', onlineUser.username);
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Box sx={{ position: 'relative' }}>
                          <Circle
                            sx={{
                              fontSize: 12,
                              color: getRoomStatusColor(onlineUser.status),
                            }}
                          />
                        </Box>
                      </ListItemIcon>
                      <ListItemText
                        primary={onlineUser.display_name}
                        primaryTypographyProps={{
                          fontSize: '0.875rem',
                        }}
                      />
                    </ListItemButton>
                  </ListItem>
                ))
            )}
          </List>
        </Box>
      </Box>

      {/* User info at bottom */}
      <Box
        sx={{
          p: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Circle
            sx={{
              fontSize: 8,
              color: getRoomStatusColor(user?.status || 'offline'),
            }}
          />
          <Typography variant="caption" color="text.secondary">
            {user?.display_name || 'Guest'}
          </Typography>
        </Box>
      </Box>
    </Drawer>
  );
};

export default Sidebar;
