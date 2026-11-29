async function up(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS support_sessions (
      id CHAR(36) NOT NULL,
      token_hash CHAR(64) NOT NULL,
      role ENUM('visitor', 'admin') NOT NULL,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(254) NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_support_sessions_token (token_hash),
      KEY idx_support_sessions_expiry (expires_at),
      KEY idx_support_sessions_role (role, last_seen_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS support_conversations (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      visitor_session_id CHAR(36) NOT NULL,
      status ENUM('open', 'closed') NOT NULL DEFAULT 'open',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_support_conversations_status_updated (status, updated_at),
      KEY idx_support_conversations_visitor (visitor_session_id, id),
      CONSTRAINT fk_support_conversations_session FOREIGN KEY (visitor_session_id) REFERENCES support_sessions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS support_messages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      conversation_id BIGINT UNSIGNED NOT NULL,
      sender_role ENUM('visitor', 'admin') NOT NULL,
      sender_name VARCHAR(120) NOT NULL,
      body VARCHAR(4000) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_support_messages_conversation (conversation_id, id),
      CONSTRAINT fk_support_messages_conversation FOREIGN KEY (conversation_id) REFERENCES support_conversations(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

module.exports = { up }
