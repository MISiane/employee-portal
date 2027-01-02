// Styles shared by the month grid, the phone list and the day detail.
export const chipClass = (status) =>
  status === 'pending'
    ? 'border border-dashed border-amber-300 bg-amber-50 text-amber-700'
    : 'border border-transparent bg-[#f3e5f5] text-[#800080]';

export const personOf = (entry) => {
  const [first, ...rest] = String(entry.name || '').split(' ');
  return {
    first_name: first,
    last_name: rest.join(' '),
    avatar_url: entry.avatar_url,
    gender: entry.gender,
    avatar_config: entry.avatar_config,
  };
};
