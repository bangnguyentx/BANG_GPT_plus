-- Cloudflare D1 Schema for API AI v4.0
CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Người dùng',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  pwd_version INTEGER NOT NULL DEFAULT 1,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  password_changed_at INTEGER,
  active_key TEXT,
  plan_type TEXT,
  key_tier TEXT DEFAULT 'pro',
  key_expires_at INTEGER,
  device_ids TEXT NOT NULL DEFAULT '[]',
  daily_msg_count INTEGER NOT NULL DEFAULT 0,
  daily_token_count INTEGER NOT NULL DEFAULT 0,
  bonus_tokens INTEGER NOT NULL DEFAULT 0,
  last_usage_date TEXT,
  banned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS license_keys (
  key_code TEXT PRIMARY KEY,
  plan_type TEXT NOT NULL,
  key_tier TEXT NOT NULL DEFAULT 'pro',
  duration_days INTEGER NOT NULL,
  max_devices INTEGER NOT NULL DEFAULT 2,
  bound_email TEXT,
  status TEXT NOT NULL DEFAULT 'unused',
  activated_at INTEGER,
  expires_at INTEGER,
  note TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reset_requests (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  key_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  new_temp_password TEXT,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER
);

CREATE TABLE IF NOT EXISTS app_config (
  cfg_key TEXT PRIMARY KEY,
  cfg_value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_chats (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  title TEXT NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'chat',
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_memories (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS security_logs (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  probe_type TEXT NOT NULL,
  snippet TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_contexts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  history_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_teams (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_tutors (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_skills (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_mcp_servers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS model_usage_logs (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  model_id TEXT NOT NULL,
  tokens INTEGER NOT NULL,
  date_vn TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS fallback_alerts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  model_id TEXT NOT NULL,
  from_provider TEXT NOT NULL,
  to_provider TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 0,
  detail TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS gift_codes (
  code TEXT PRIMARY KEY,
  reward_type TEXT NOT NULL DEFAULT 'bonus_tokens',
  reward_value INTEGER NOT NULL DEFAULT 500000,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  used_by_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active',
  note TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_prompts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_journal (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);


-- v4.0 CentriX Edition Tables (Profile, Google OAuth, Trial Guard, VietQR Orders, Wallet, Tasks, Resources, Connectors)
CREATE TABLE IF NOT EXISTS payment_orders (
  id TEXT PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  order_type TEXT NOT NULL DEFAULT 'plan',
  tier TEXT DEFAULT 'pro',
  months INTEGER NOT NULL DEFAULT 1,
  amount_vnd INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  provider_ref TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  amount_vnd INTEGER NOT NULL,
  kind TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS trial_devices (
  device_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  claimed_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_tasks (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_resources (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_connectors (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- v6.0 Tables: Password Reset Tokens, Anti-Abuse Promo Devices, Queued Plans
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  otp_code TEXT DEFAULT '',
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS promo_devices (
  device_id TEXT NOT NULL,
  promo_type TEXT NOT NULL,
  email TEXT NOT NULL,
  claimed_at INTEGER NOT NULL,
  PRIMARY KEY (device_id, promo_type)
);

CREATE TABLE IF NOT EXISTS queued_plans (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  tier TEXT NOT NULL,
  months INTEGER NOT NULL,
  days INTEGER NOT NULL,
  source_order TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued',
  created_at INTEGER NOT NULL
);

-- v6.2 Tables: Projects Workspace & Server-Side Persistent Background Jobs
CREATE TABLE IF NOT EXISTS user_projects (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS background_jobs (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  msg_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running',
  model_label TEXT DEFAULT '',
  thinking TEXT DEFAULT '',
  content TEXT DEFAULT '',
  error TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- v6.3 Table: Multi-Provider Route Health & 3-Min Circuit Breaker Telemetry
CREATE TABLE IF NOT EXISTS provider_route_stats (
  route_key TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  ok_count INTEGER NOT NULL DEFAULT 0,
  fail_count INTEGER NOT NULL DEFAULT 0,
  consec_fails INTEGER NOT NULL DEFAULT 0,
  last_status INTEGER NOT NULL DEFAULT 0,
  last_error TEXT DEFAULT '',
  cooldown_until INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

-- v6.4 Tables: One-Time Google OAuth Exchange Codes & Rate Limit Buckets
CREATE TABLE IF NOT EXISTS oauth_exchange_codes (
  code_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  device_id TEXT NOT NULL DEFAULT 'dev-unknown',
  is_new INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL DEFAULT 0
);

-- v6.5 Tables: Multi-Device Concurrent Sessions & Encrypted GitHub Account Links
CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  device_id TEXT NOT NULL,
  device_name TEXT NOT NULL DEFAULT 'Thiết bị không tên',
  platform TEXT NOT NULL DEFAULT 'web',
  user_agent TEXT DEFAULT '',
  ip_hint TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_email ON user_sessions(email, revoked_at, last_seen_at);

CREATE TABLE IF NOT EXISTS user_github_links (
  email TEXT PRIMARY KEY,
  github_id TEXT DEFAULT '',
  github_login TEXT NOT NULL,
  github_name TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  auth_mode TEXT NOT NULL DEFAULT 'pat',
  scopes TEXT DEFAULT '',
  token_enc TEXT NOT NULL,
  selected_repo TEXT DEFAULT '',
  selected_branch TEXT DEFAULT '',
  connected_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
