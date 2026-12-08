// Turns a failed login request into a message a person can act on.
export const loginErrorMessage = (error) => {
  const res = error && error.response;

  if (!res) {
    if (error && error.code === 'ECONNABORTED') {
      return 'The server is taking too long to respond. Please wait a moment and try again.';
    }
    return "Can't reach the server. Check your internet connection and try again.";
  }

  const serverMessage = res.data && typeof res.data.error === 'string' ? res.data.error : '';
  if (res.status >= 500) {
    return 'Something went wrong on our side. Please try again in a moment.';
  }
  return serverMessage || 'Login failed. Please try again.';
};
