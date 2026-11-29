const DEFAULT_TEAM = [
  ['Community Support', 'Community liaison', 'Neighborhood questions & local resources', 'sage', 1],
  ['Youth & Family Support', 'Family outreach', 'Youth programs, family support & outreach', 'sand', 2],
  ['Neighborhood Safety', 'Safety initiatives', 'Safety concerns & community initiatives', 'blue', 3],
  ['Agent Luck', 'Police agent', 'Community policing & public safety support', 'sage', 4],
]

async function up(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS team_members (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL,
      role VARCHAR(100) NOT NULL,
      detail VARCHAR(240) NOT NULL,
      color VARCHAR(20) NOT NULL DEFAULT 'sage',
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_team_members_order (sort_order, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  for (const [name, role, detail, color, sortOrder] of DEFAULT_TEAM) {
    await db.execute(
      `INSERT INTO team_members (name, role, detail, color, sort_order)
       SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM team_members WHERE name = ? LIMIT 1)`,
      [name, role, detail, color, sortOrder, name],
    )
  }
}

module.exports = { up }
