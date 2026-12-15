PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS wallets (
  user_id TEXT PRIMARY KEY,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS checkins (
  user_id TEXT NOT NULL,
  claim_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, claim_date),
  FOREIGN KEY (user_id) REFERENCES wallets(user_id)
);

CREATE TABLE IF NOT EXISTS reward_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES wallets(user_id)
);

CREATE TABLE IF NOT EXISTS redemptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  reward_id TEXT NOT NULL,
  points_spent INTEGER NOT NULL CHECK (points_spent > 0),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES wallets(user_id)
);

CREATE INDEX IF NOT EXISTS idx_ledger_user_created
  ON reward_ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_redemptions_user_created
  ON redemptions(user_id, created_at DESC);

-- Prevent duplicate ledger entries for the same reward event.
CREATE UNIQUE INDEX IF NOT EXISTS idx_reward_ledger_unique_reference
  ON reward_ledger(user_id, reason, reference_id)
  WHERE reference_id IS NOT NULL;
