async function up(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      id CHAR(36) NOT NULL,
      token_hash CHAR(64) NOT NULL,
      admin_user_id BIGINT UNSIGNED NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_admin_sessions_token (token_hash),
      KEY idx_admin_sessions_admin_expiry (admin_user_id, expires_at),
      CONSTRAINT fk_admin_sessions_user FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.execute("DELETE FROM support_sessions WHERE role = 'admin'")
  await db.execute('ALTER TABLE support_sessions DROP FOREIGN KEY fk_support_sessions_admin')
  await db.execute('ALTER TABLE support_sessions DROP INDEX idx_support_sessions_admin')
  await db.execute('ALTER TABLE support_sessions DROP COLUMN admin_user_id')
}

module.exports = { up }
