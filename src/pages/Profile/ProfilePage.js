import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Avatar,
  Grid,
  Divider,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Chip,
} from '@mui/material';
import {
  Person as PersonIcon,
  Edit as EditIcon,
  Lock as LockIcon,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';

const ProfilePage = () => {
  const { user, updateProfile, updateStatus } = useAuth();
  
  const [profileData, setProfileData] = useState({
    displayName: '',
    avatarUrl: '',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [status, setStatus] = useState('offline');
  const [editMode, setEditMode] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setProfileData({
        displayName: user.display_name || '',
        avatarUrl: user.avatar_url || '',
      });
      setStatus(user.status || 'offline');
    }
  }, [user]);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleStatusChange = async (newStatus) => {
    setLoading(true);
    setError('');
    
    try {
      const result = await updateStatus(newStatus);
      if (result.success) {
        setStatus(newStatus);
        setSuccess('Status updated successfully');
      } else {
        setError(result.error || 'Failed to update status');
      }
    } catch (error) {
      setError('Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await updateProfile(profileData);
      if (result.success) {
        setSuccess('Profile updated successfully');
        setEditMode(false);
      } else {
        setError(result.error || 'Failed to update profile');
      }
    } catch (error) {
      setError('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate password data
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setError('All password fields are required');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordData.newPassword)) {
      setError('New password must contain at least one lowercase letter, one uppercase letter, and one number');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const result = await authAPI.changePassword(passwordData);
      if (result.success) {
        setSuccess('Password changed successfully');
        setChangePasswordOpen(false);
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        setError(result.error || 'Failed to change password');
      }
    } catch (error) {
      setError('Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const statusOptions = [
    { value: 'online', label: 'Online', color: 'success' },
    { value: 'away', label: 'Away', color: 'warning' },
    { value: 'busy', label: 'Busy', color: 'error' },
    { value: 'offline', label: 'Offline', color: 'default' },
  ];

  const currentStatus = statusOptions.find(s => s.value === status);

  if (!user) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography>Loading profile...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 600 }}>
        Profile
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Profile Information */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6">Profile Information</Typography>
                <Button
                  variant={editMode ? 'contained' : 'outlined'}
                  startIcon={editMode ? <PersonIcon /> : <EditIcon />}
                  onClick={() => setEditMode(!editMode)}
                >
                  {editMode ? 'Save' : 'Edit'}
                </Button>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar
                  src={profileData.avatarUrl}
                  sx={{ width: 80, height: 80, mr: 3 }}
                >
                  {user.display_name?.charAt(0)?.toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="h5">{user.display_name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    @{user.username}
                  </Typography>
                  <Chip
                    label={currentStatus?.label || 'Offline'}
                    color={currentStatus?.color || 'default'}
                    size="small"
                    sx={{ mt: 1 }}
                  />
                </Box>
              </Box>

              {editMode ? (
                <form onSubmit={handleProfileSubmit}>
                  <TextField
                    fullWidth
                    label="Display Name"
                    name="displayName"
                    value={profileData.displayName}
                    onChange={handleProfileChange}
                    margin="normal"
                    required
                  />
                  <TextField
                    fullWidth
                    label="Avatar URL"
                    name="avatarUrl"
                    value={profileData.avatarUrl}
                    onChange={handleProfileChange}
                    margin="normal"
                    helperText="Optional: URL to your profile picture"
                  />
                  <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                    <Button type="submit" variant="contained" disabled={loading}>
                      {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button onClick={() => setEditMode(false)} variant="outlined">
                      Cancel
                    </Button>
                  </Box>
                </form>
              ) : (
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Email: {user.email}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Display Name: {profileData.displayName || 'Not set'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Member Since: {new Date(user.created_at).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Last Seen: {new Date(user.last_seen).toLocaleString()}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Status and Settings */}
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Status</Typography>
              <List dense>
                {statusOptions.map((statusOption) => (
                  <ListItem
                    key={statusOption.value}
                    button
                    selected={status === statusOption.value}
                    onClick={() => handleStatusChange(statusOption.value)}
                    disabled={loading}
                  >
                    <ListItemText
                      primary={statusOption.label}
                      primaryTypographyProps={{
                        sx: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                        },
                      }}
                    />
                    <Chip
                      label={statusOption.label}
                      color={statusOption.color}
                      size="small"
                      variant={status === statusOption.value ? 'filled' : 'outlined'}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Security</Typography>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<LockIcon />}
                onClick={() => setChangePasswordOpen(true)}
              >
                Change Password
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Change Password Dialog */}
      <Dialog open={changePasswordOpen} onClose={() => setChangePasswordOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Change Password</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Current Password"
            name="currentPassword"
            type={showPasswords.current ? 'text' : 'password'}
            value={passwordData.currentPassword}
            onChange={handlePasswordChange}
            margin="normal"
            InputProps={{
              endAdornment: (
                <Button onClick={() => togglePasswordVisibility('current')}>
                  {showPasswords.current ? <VisibilityOff /> : <Visibility />}
                </Button>
              ),
            }}
          />
          <TextField
            fullWidth
            label="New Password"
            name="newPassword"
            type={showPasswords.new ? 'text' : 'password'}
            value={passwordData.newPassword}
            onChange={handlePasswordChange}
            margin="normal"
            helperText="Must contain uppercase, lowercase, and number"
            InputProps={{
              endAdornment: (
                <Button onClick={() => togglePasswordVisibility('new')}>
                  {showPasswords.new ? <VisibilityOff /> : <Visibility />}
                </Button>
              ),
            }}
          />
          <TextField
            fullWidth
            label="Confirm New Password"
            name="confirmPassword"
            type={showPasswords.confirm ? 'text' : 'password'}
            value={passwordData.confirmPassword}
            onChange={handlePasswordChange}
            margin="normal"
            InputProps={{
              endAdornment: (
                <Button onClick={() => togglePasswordVisibility('confirm')}>
                  {showPasswords.confirm ? <VisibilityOff /> : <Visibility />}
                </Button>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setChangePasswordOpen(false)}>Cancel</Button>
          <Button
            onClick={handlePasswordSubmit}
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Changing...' : 'Change Password'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProfilePage;
