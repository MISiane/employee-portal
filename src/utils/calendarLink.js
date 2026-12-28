// Link to the leave calendar showing a request's month and department, with the requested
// days outlined. Used from the admin leave screens.
export const calendarLink = (request) => {
  const params = new URLSearchParams();
  const start = String(request?.start_date || '').slice(0, 10);
  const end = String(request?.end_date || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    params.set('month', start.slice(0, 7));
    params.set('from', start);
    params.set('to', /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : start);
  }
  if (request?.department) params.set('department', String(request.department).trim());
  const query = params.toString();
  return `/leave-calendar${query ? `?${query}` : ''}`;
};
