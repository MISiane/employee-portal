import api from './config';

export const getLeaveBalances = async (year) => {
  const params = year ? { year } : {};
  const response = await api.get('/leave/balances', { params });
  return response.data;
};

// Admin: preview / start a new HR-managed leave balance cycle
export const getBalanceResetPreview = async () => {
  const response = await api.get('/leave/balances/reset/preview');
  return response.data;
};

export const resetLeaveBalances = async (year) => {
  const response = await api.post('/leave/balances/reset', { year });
  return response.data;
};

export const getLeaveBalanceAudit = async (userId) => {
  const response = await api.get(`/leave/balances/${userId}/audit`);
  return response.data;
};

export const getMyLeaveRequests = async (params = {}) => {
  const response = await api.get('/leave/requests', { params });
  return response.data;
};

export const createLeaveRequest = async (data) => {
  const response = await api.post('/leave/requests', data);
  return response.data;
};

// ----- Supervisor approval -----
export const getSupervisorInfo = async () => {
  const response = await api.get('/leave/supervisor/me');
  return response.data;
};

export const getSupervisorRequests = async (params = {}) => {
  const response = await api.get('/leave/supervisor/requests', { params });
  return response.data;
};

export const decideAsSupervisor = async (id, decision, notes) => {
  const response = await api.put(`/leave/requests/${id}/supervisor`, { decision, notes });
  return response.data;
};

// Admin: who supervises which departments
export const getSupervisorAssignments = async () => {
  const response = await api.get('/leave/supervisors');
  return response.data;
};

export const setSupervisorDepartments = async (userId, departments) => {
  const response = await api.put(`/leave/supervisors/${userId}`, { departments });
  return response.data;
};

// Who is off, for the leave calendar. params: { from, to, department }
export const getLeaveCalendar = async (params = {}) => {
  const response = await api.get('/leave/calendar', { params });
  return response.data;
};
