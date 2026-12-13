import { useEffect, useState } from 'react';
import { getTriviaLeaderboard } from '../../api/trivia';

const medal = (rank) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null);

const initials = (name) =>
  (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

const Row = ({ row, isMe }) => (
  <li
    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${isMe ? 'bg-purple-50 ring-1 ring-[#800080]/30' : 'bg-white'}`}
  >
    <span className="w-8 flex-shrink-0 text-center text-sm font-bold text-gray-700">
      {medal(row.rank) || row.rank}
      {row.tied && <span className="block text-[9px] font-medium leading-none text-gray-400">tied</span>}
    </span>
    {row.avatar_url ? (
      <img src={row.avatar_url} alt="" className="h-9 w-9 flex-shrink-0 rounded-full object-cover" />
    ) : (
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-purple-100 text-xs font-semibold text-purple-700">
        {initials(row.name)}
      </span>
    )}
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium text-gray-900">
        {row.name}
        {isMe && <span className="ml-2 rounded-full bg-[#800080] px-2 py-0.5 text-[10px] font-semibold text-white">You</span>}
      </p>
      <p className="truncate text-xs text-gray-500">
        {row.department || 'General'}
        {row.best_streak > 1 && (
          <span title="Longest run of days answered in a row"> · 🔥 {row.best_streak}-day streak</span>
        )}
      </p>
    </div>
    <div className="flex-shrink-0 text-right">
      <p className="text-sm font-bold text-gray-900">{row.points}</p>
      <p
        className="whitespace-nowrap text-[11px] text-gray-500"
        title={`${row.correct} correct answers${row.bonus > 0 ? ` + ${row.bonus} streak bonus` : ''}`}
      >
        {row.points === 1 ? 'point' : 'points'}
        {row.bonus > 0 && <span className="font-medium text-amber-600"> (+{row.bonus})</span>}
      </p>
    </div>
  </li>
);

const TriviaLeaderboard = ({ bare = false }) => {
  const [period, setPeriod] = useState('month');
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(false);
    getTriviaLeaderboard(period)
      .then((d) => alive && setData(d))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [period]);

  const tabs = [
    { id: 'week', label: 'This week' },
    { id: 'month', label: 'This month' },
    { id: 'all', label: 'All time' },
  ];

  const meInList = data?.leaders?.some((r) => r.user_id === data.me?.user_id);

  return (
    <div className={bare ? '' : 'rounded-xl sm:rounded-2xl border border-[#e6cce6] bg-white p-4 sm:p-6 shadow-sm'}>
      <div className={`mb-4 flex flex-wrap items-center justify-between gap-2 ${bare ? 'pr-10' : ''}`}>
        <h2 className="text-base sm:text-lg font-bold text-gray-900">🏆 Leaderboard</h2>
        <div className="inline-flex rounded-xl bg-gray-100 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPeriod(t.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                period === t.id ? 'bg-white text-[#800080] shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">Could not load the leaderboard.</p>}
      {!error && !data && <p className="text-sm text-gray-500">Loading…</p>}
      {data && data.leaders.length === 0 && (
        <p className="text-sm text-gray-600">No scores yet{period === 'week' ? ' this week' : period === 'month' ? ' this month' : ''}. Be the first on the board!</p>
      )}
      {data && data.leaders.length > 0 && (
        <>
          <details className="mb-2 text-xs text-gray-500">
            <summary className="cursor-pointer select-none font-medium text-[#800080]">How points work</summary>
            <div className="mt-1.5 space-y-1 rounded-lg bg-gray-50 p-2.5 leading-relaxed">
              <p>1 point for every correct answer.</p>
              {data.streak_bonuses?.length > 0 && (
                <p>
                  Streak bonus: answer correctly on consecutive days and earn{' '}
                  {data.streak_bonuses.map((b) => `+${b.points} at ${b.days} correct days`).join(', ')}. A wrong
                  answer doesn't break your run, it just doesn't add to the bonus. A missed day starts a new run.
                </p>
              )}
              <p>The number in brackets is the bonus. 🔥 shows your longest run of days answered. Ties are broken by that streak, then fewest wrong answers.</p>
            </div>
          </details>
          {/* Only the list scrolls; the tabs above and "Your position" below stay in view */}
          <ul
            className={`space-y-1.5 overflow-y-auto overscroll-contain pr-1 ${bare ? 'max-h-[48vh]' : 'max-h-[60vh]'}`}
          >
            {data.leaders.map((r) => (
              <Row key={r.user_id} row={r} isMe={r.user_id === data.me?.user_id} />
            ))}
          </ul>
          {data.me && !meInList && (
            <div className="mt-3 border-t border-gray-200 pt-3">
              <p className="mb-1.5 text-xs text-gray-500">Your position</p>
              <ul>
                <Row row={data.me} isMe />
              </ul>
            </div>
          )}
          {!data.me && <p className="mt-3 text-xs text-gray-500">Answer a question to join the leaderboard.</p>}
        </>
      )}
    </div>
  );
};

export default TriviaLeaderboard;
