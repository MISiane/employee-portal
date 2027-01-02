import { useSearchParams } from 'react-router-dom';
import { LightBulbIcon } from '@heroicons/react/24/outline';
import { PageHeader, Tabs } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import TriviaCard from '../components/Trivia/TriviaCard';
import TriviaLeaderboard from '../components/Trivia/TriviaLeaderboard';
import TriviaAdmin from '../components/Trivia/TriviaAdmin';

const Trivia = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';

  const tabs = [
    { id: 'today', label: 'Today' },
    { id: 'leaderboard', label: 'Leaderboard' },
    ...(isAdmin ? [{ id: 'manage', label: 'Manage questions' }] : []),
  ];
  const requested = params.get('tab');
  const tab = tabs.some((t) => t.id === requested) ? requested : 'today';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        icon={LightBulbIcon}
        title="Daily Trivia"
        subtitle="One question a day about our hotel, our values and our handbook."
      >
        <Tabs
          items={tabs.map((t) => ({ key: t.id, label: t.label }))}
          value={tab}
          onChange={(id) => setParams(id === 'today' ? {} : { tab: id }, { replace: true })}
        />
      </PageHeader>

      {tab === 'today' && <TriviaCard />}
      {tab === 'leaderboard' && <TriviaLeaderboard />}
      {tab === 'manage' && isAdmin && <TriviaAdmin />}
    </div>
  );
};

export default Trivia;
