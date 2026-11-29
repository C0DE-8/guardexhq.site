const crypto = require('node:crypto')

async function up(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(254) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      must_change_password TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_admin_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await db.execute('ALTER TABLE support_sessions ADD COLUMN admin_user_id BIGINT UNSIGNED NULL AFTER email')
  await db.execute('ALTER TABLE support_sessions ADD KEY idx_support_sessions_admin (admin_user_id)')
  await db.execute('ALTER TABLE support_sessions ADD CONSTRAINT fk_support_sessions_admin FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE')
  await db.execute("DELETE FROM support_sessions WHERE role = 'admin'")

  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = `scrypt$${salt}$${crypto.scryptSync('123456', salt, 64).toString('hex')}`
  await db.execute(
    `INSERT INTO admin_users (name, email, password_hash, is_active, must_change_password)
     SELECT ?, ?, ?, 1, 1 WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE email = ?)`,
    ['GuardexHQ Admin', 'admin@admin.com', passwordHash, 'admin@admin.com'],
  )
}

module.exports = { up }
