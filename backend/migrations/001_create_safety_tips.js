const starterTips = [
  ['home-safety', 'At home', 'Lock doors and windows, use exterior lighting, and ask a trusted neighbor to keep an eye on your home when you travel.', 'HOME SAFETY', 1],
  ['personal-safety', 'On the move', 'Stay aware of your surroundings, plan a well-lit route, and let someone you trust know when you expect to arrive.', 'PERSONAL SAFETY', 2],
  ['digital-safety', 'Online', 'Pause before sharing personal details or clicking unexpected links. Verify urgent requests through a trusted number or website.', 'DIGITAL SAFETY', 3],
  ['emergency-help', 'In an emergency', 'Move to a safer place if you can and call your local emergency number. This site and its chat are not emergency services.', 'URGENT HELP', 4],
]

async function up(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS safety_tips (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      slug VARCHAR(120) NOT NULL,
      title VARCHAR(180) NOT NULL,
      summary TEXT NOT NULL,
      category VARCHAR(80) NOT NULL,
      is_published TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_safety_tips_slug (slug),
      KEY idx_safety_tips_published_order (is_published, sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  for (const tip of starterTips) {
    await db.execute(
      'INSERT IGNORE INTO safety_tips (slug, title, summary, category, is_published, sort_order) VALUES (?, ?, ?, ?, 1, ?)',
      tip,
    )
  }
}

module.exports = { up }
