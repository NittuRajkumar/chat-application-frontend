import React from 'react';
import { Box, Typography, Avatar } from '@mui/material';

const TypingIndicator = ({ users }) => {
  if (!users || users.length === 0) {
    return null;
  }

  const getTypingText = () => {
    if (users.length === 1) {
      return `${users[0].display_name} is typing...`;
    } else if (users.length === 2) {
      return `${users[0].display_name} and ${users[1].display_name} are typing...`;
    } else {
      return `${users[0].display_name} and ${users.length - 1} others are typing...`;
    }
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1 }}>
      {/* Show avatars for first 3 users */}
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {users.slice(0, 3).map((user, index) => (
          <Avatar
            key={user.id}
            src={user.avatar_url}
            sx={{
              width: 24,
              height: 24,
              ml: index > 0 ? -1 : 0,
              border: '2px solid',
              borderColor: 'background.paper',
            }}
          >
            {user.display_name?.charAt(0)?.toUpperCase()}
          </Avatar>
        ))}
        {users.length > 3 && (
          <Box
            sx={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              backgroundColor: 'grey.300',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              ml: -1,
              border: '2px solid',
              borderColor: 'background.paper',
              fontSize: '0.7rem',
              fontWeight: 600,
            }}
          >
            +{users.length - 3}
          </Box>
        )}
      </Box>
      
      {/* Typing text with animated dots */}
      <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>
        {getTypingText()}
        <Box sx={{ display: 'flex', ml: 0.5 }}>
          <Box
            sx={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              backgroundColor: 'text.secondary',
              mx: 0.5,
              animation: 'typing 1.4s infinite',
              '&:nth-of-type(2)': {
                animationDelay: '0.2s',
              },
              '&:nth-of-type(3)': {
                animationDelay: '0.4s',
              },
            }}
          />
          <Box
            sx={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              backgroundColor: 'text.secondary',
              mx: 0.5,
              animation: 'typing 1.4s infinite',
              animationDelay: '0.2s',
            }}
          />
          <Box
            sx={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              backgroundColor: 'text.secondary',
              mx: 0.5,
              animation: 'typing 1.4s infinite',
              animationDelay: '0.4s',
            }}
          />
        </Box>
      </Typography>
      
      {/* CSS animation */}
      <style jsx>{`
        @keyframes typing {
          0%, 60%, 100% {
            transform: translateY(0);
            opacity: 0.7;
          }
          30% {
            transform: translateY(-10px);
            opacity: 1;
          }
        }
      `}</style>
    </Box>
  );
};

export default TypingIndicator;
