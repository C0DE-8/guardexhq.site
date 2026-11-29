async function up(db) {
  const visitors = await db.query(
    "SELECT id, LOWER(TRIM(email)) AS normalizedEmail FROM support_sessions WHERE role = 'visitor' ORDER BY created_at ASC, id ASC",
  )
  const byEmail = new Map()
  for (const visitor of visitors) {
    const group = byEmail.get(visitor.normalizedEmail) || []
    group.push(visitor.id)
    byEmail.set(visitor.normalizedEmail, group)
  }

  for (const [email, sessionIds] of byEmail) {
    if (sessionIds.length === 1) {
      await db.execute('UPDATE support_sessions SET email = ? WHERE id = ?', [email, sessionIds[0]])
      continue
    }

    const placeholders = sessionIds.map(() => '?').join(', ')
    const openConversations = await db.query(
      `SELECT id, visitor_session_id AS visitorSessionId FROM support_conversations
       WHERE status = 'open' AND visitor_session_id IN (${placeholders})
       ORDER BY updated_at DESC, id DESC`,
      sessionIds,
    )
    const canonicalConversationId = openConversations[0]?.id
    const canonicalSessionId = openConversations[0]?.visitorSessionId || sessionIds[sessionIds.length - 1]

    if (canonicalConversationId) {
      for (const conversation of openConversations.slice(1)) {
        await db.execute(
          'UPDATE support_messages SET conversation_id = ? WHERE conversation_id = ?',
          [canonicalConversationId, conversation.id],
        )
        await db.execute('DELETE FROM support_conversations WHERE id = ?', [conversation.id])
      }
    }

    const duplicateIds = sessionIds.filter((id) => String(id) !== String(canonicalSessionId))
    if (duplicateIds.length) {
      const duplicatePlaceholders = duplicateIds.map(() => '?').join(', ')
      await db.execute(
        `UPDATE support_conversations SET visitor_session_id = ? WHERE visitor_session_id IN (${duplicatePlaceholders})`,
        [canonicalSessionId, ...duplicateIds],
      )
      await db.execute(
        `DELETE FROM support_sessions WHERE id IN (${duplicatePlaceholders})`,
        duplicateIds,
      )
    }

    await db.execute(
      `UPDATE support_sessions
       SET email = ?,
           expires_at = IF(EXISTS (SELECT 1 FROM support_conversations WHERE visitor_session_id = ? AND status = 'open'), DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 30 DAY), expires_at)
       WHERE id = ?`,
      [email, canonicalSessionId, canonicalSessionId],
    )
  }

  await db.execute("UPDATE support_sessions SET email = LOWER(TRIM(email)) WHERE role = 'visitor'")
  await db.execute('ALTER TABLE support_sessions ADD UNIQUE KEY uq_support_sessions_visitor_email (email)')
}

module.exports = { up }
