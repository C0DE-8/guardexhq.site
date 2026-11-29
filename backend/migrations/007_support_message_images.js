async function up(db) {
  await db.execute(`
    ALTER TABLE support_messages
      ADD COLUMN image_gateway_id VARCHAR(190) NULL AFTER body,
      ADD COLUMN image_url TEXT NULL AFTER image_gateway_id,
      ADD COLUMN image_name VARCHAR(255) NULL AFTER image_url,
      ADD COLUMN image_mime_type VARCHAR(100) NULL AFTER image_name
  `)
}

module.exports = { up }
