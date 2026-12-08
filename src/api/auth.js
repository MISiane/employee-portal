import api from './config';

// The free hosting plan puts the server to sleep when it is idle; waking it can take
// close to a minute, so give the first login more time than the default.
const LOGIN_TIMEOUT_MS = 90000;

export const login = async (email, password, remember = false) => {
  const response = await api.post('/auth/login', { email, password, remember }, { timeout: LOGIN_TIMEOUT_MS });
  return response.data;
};

export const register = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// Upload profile picture - make sure the URL matches
export const uploadAvatar = async (formData) => {
  const response = await api.post('/upload-avatar', formData, {  // Note: /upload-avatar, not /users/upload-avatar
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

// Delete profile picture
export const deleteAvatar = async () => {
  const response = await api.delete('/delete-avatar');
  return response.data;
};

// "Forgot password?": asks the Admin office for a new temporary password.
// The server always answers the same way, whether or not the email has an account.
export const requestPasswordReset = async (email, note = '') => {
  const response = await api.post('/auth/forgot-password', { email, note });
  return response.data;
};
