import React from 'react';
import { Box, List, ListItem, Typography, Avatar, Chip } from '@mui/material';
import { formatDistanceToNow } from 'date-fns';

const MessageList = ({ messages, currentUserId }) => {
  if (!messages || messages.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="body2" color="text.secondary">
          No messages yet. Start the conversation!
        </Typography>
      </Box>
    );
  }

  const formatMessageTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return 'Unknown time';
    }
  };

  const groupMessagesByDate = (messages) => {
    const groups = {};
    
    messages.forEach(message => {
      const date = new Date(message.created_at).toDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });
    
    return groups;
  };

  const messageGroups = groupMessagesByDate(messages);

  return (
    <List sx={{ p: 0 }}>
      {Object.entries(messageGroups).map(([date, dateMessages]) => (
        <React.Fragment key={date}>
          {/* Date separator */}
          <ListItem sx={{ justifyContent: 'center', py: 1 }}>
            <Chip
              label={date === new Date().toDateString() ? 'Today' : date}
              size="small"
              variant="outlined"
              sx={{ backgroundColor: 'background.paper' }}
            />
          </ListItem>
          
          {/* Messages for this date */}
          {dateMessages.map((message, index) => {
            const isOwnMessage = message.sender_id === currentUserId;
            const showAvatar = index === 0 || dateMessages[index - 1].sender_id !== message.sender_id;
            
            return (
              <ListItem
                key={message.id}
                sx={{
                  flexDirection: 'column',
                  alignItems: isOwnMessage ? 'flex-end' : 'flex-start',
                  p: 1,
                  py: 0.5,
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    maxWidth: '70%',
                    flexDirection: isOwnMessage ? 'row-reverse' : 'row',
                    gap: 1,
                  }}
                >
                  {/* Avatar */}
                  {showAvatar && !isOwnMessage && (
                    <Avatar
                      src={message.avatar_url}
                      sx={{ width: 32, height: 32 }}
                    >
                      {message.display_name?.charAt(0)?.toUpperCase()}
                    </Avatar>
                  )}
                  
                  {/* Message content */}
                  <Box
                    sx={{
                      backgroundColor: isOwnMessage ? 'primary.main' : 'background.paper',
                      color: isOwnMessage ? 'primary.contrastText' : 'text.primary',
                      borderRadius: 2,
                      px: 2,
                      py: 1,
                      boxShadow: 1,
                      minWidth: 80,
                    }}
                  >
                    {/* Show username for other users' messages */}
                    {!isOwnMessage && showAvatar && (
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 600,
                          display: 'block',
                          mb: 0.5,
                          opacity: 0.8,
                        }}
                      >
                        {message.display_name}
                      </Typography>
                    )}
                    
                    {/* Message text */}
                    <Typography
                      variant="body2"
                      sx={{
                        wordBreak: 'break-word',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {message.content}
                    </Typography>
                    
                    {/* Message metadata */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
                        gap: 0.5,
                        mt: 0.5,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontSize: '0.7rem',
                          opacity: 0.7,
                        }}
                      >
                        {formatMessageTime(message.created_at)}
                      </Typography>
                      
                      {message.is_edited && (
                        <Typography
                          variant="caption"
                          sx={{
                            fontSize: '0.7rem',
                            opacity: 0.7,
                            fontStyle: 'italic',
                          }}
                        >
                          edited
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Box>
              </ListItem>
            );
          })}
        </React.Fragment>
      ))}
    </List>
  );
};

export default MessageList;
