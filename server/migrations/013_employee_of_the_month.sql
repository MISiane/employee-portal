-- Employee of the Month: HR enters the nominees, employees vote on the portal,
-- HR confirms the winner. Idempotent: runs on every server start.

CREATE TABLE IF NOT EXISTS eotm_rounds (
  id SERIAL PRIMARY KEY,
  period_month DATE NOT NULL,                    -- first day of the month being honoured
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'open', 'closed', 'announced')),
  opens_at TIMESTAMPTZ,                          -- optional, shown to employees
  closes_at TIMESTAMPTZ,                         -- optional, votes are refused after it
  -- How much employees see once the winner is announced:
  --   winner = winner only, participation = winner + % who voted, full = every nominee's count
  result_visibility TEXT NOT NULL DEFAULT 'participation'
    CHECK (result_visibility IN ('winner', 'participation', 'full')),
  winner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  winner_note TEXT,                              -- optional line from HR shown with the winner
  eligible_voters INTEGER,                       -- snapshot taken when voting closes
  total_votes INTEGER,                           -- snapshot taken when voting closes
  opened_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  announced_at TIMESTAMPTZ,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT eotm_rounds_month_is_first CHECK (EXTRACT(DAY FROM period_month) = 1)
);

-- One round per month.
CREATE UNIQUE INDEX IF NOT EXISTS idx_eotm_rounds_month ON eotm_rounds (period_month);
-- Only one round can be collecting votes at a time.
CREATE UNIQUE INDEX IF NOT EXISTS idx_eotm_rounds_one_open ON eotm_rounds ((status)) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS eotm_nominees (
  id SERIAL PRIMARY KEY,
  round_id INTEGER NOT NULL REFERENCES eotm_rounds(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blurb TEXT,                                    -- why they were nominated, written by HR
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (round_id, user_id),
  UNIQUE (id, round_id)                          -- lets a vote point at (nominee, round) together
);

CREATE TABLE IF NOT EXISTS eotm_votes (
  id SERIAL PRIMARY KEY,
  round_id INTEGER NOT NULL REFERENCES eotm_rounds(id) ON DELETE CASCADE,
  voter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nominee_id INTEGER NOT NULL,
  nominee_user_id INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- One vote per person per round, and nobody can vote for themselves.
  UNIQUE (round_id, voter_id),
  CONSTRAINT eotm_no_self_vote CHECK (voter_id <> nominee_user_id),
  -- The chosen nominee must belong to the same round as the vote.
  FOREIGN KEY (nominee_id, round_id) REFERENCES eotm_nominees (id, round_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_eotm_votes_round ON eotm_votes (round_id, nominee_id);
