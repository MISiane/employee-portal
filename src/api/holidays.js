import api from './config';

export const getHolidays = async (year) => (await api.get('/holidays', { params: { year } })).data;
export const getHolidaysBetween = async (from, to) => (await api.get('/holidays', { params: { from, to } })).data;
export const createHoliday = async (holiday) => (await api.post('/holidays', holiday)).data;
export const updateHoliday = async (id, holiday) => (await api.put(`/holidays/${id}`, holiday)).data;
export const deleteHoliday = async (id) => (await api.delete(`/holidays/${id}`)).data;
