// Styles shared by the month grid, the phone list and the day detail.
export const chipClass = (status) =>
  status === 'pending'
    ? 'border border-dashed border-amber-300 bg-amber-50 text-amber-700'
    : 'border border-transparent bg-[#f3e5f5] text-brand-600';

export const personOf = (entry) => {
  const [first, ...rest] = String(entry.name || '').split(' ');
  return {
    id: entry.user_id,
    first_name: first,
    last_name: rest.join(' '),
    avatar_url: entry.avatar_url,
    avatar_seed: entry.avatar_seed,
  };
};
