// Who employees should contact for help signing in. Change these in one place,
// or override them with environment variables (Vercel > Settings > Environment Variables)
// without touching the code.
export const SUPPORT = {
  email: import.meta.env.VITE_SUPPORT_EMAIL || 'ianemina.artstream@gmail.com',
  office: import.meta.env.VITE_SUPPORT_OFFICE || 'Admin office',
  phone: import.meta.env.VITE_SUPPORT_PHONE || '',
};

// Optional. When set, the login footer shows a "Privacy Policy" link to it.
export const PRIVACY_URL = import.meta.env.VITE_PRIVACY_URL || '';
