import { pool } from "../config/db.js";
import { socketHandler } from "../sockets/socketHandler.js";

export async function sendMessage(req, res) {
  try {

    const { conversationId, content, type = "text", attachments = [], replyTo } = req.body;
    const senderId = req.user.userId;

    const memberCheck = await pool.query(
      `SELECT * FROM conversation_members
       WHERE user_id = $1 AND conversation_id = $2`,
      [senderId, conversationId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        message: "Not a member of this conversation"
      });
    };

    const message = await pool.query(
      `
      INSERT INTO messages (conversation_id, sender_id, content, type, reply_to)
      VALUES ($1,$2,$3, $4, $5)
      RETURNING *,
       (SELECT username FROM users WHERE id = sender_id) AS sender_name
       `,
      [conversationId, senderId, content, type, replyTo]
    );

      if(message.rows[0].reply_to){
          const reply = await pool.query(
            `
           SELECT
            m.id,
            m.content,
            m.sender_id,
            u.username AS sender_name
        FROM messages m
        JOIN users u
        ON u.id = m.sender_id
        WHERE m.id = $1;
            `,
            [message.rows[0].reply_to]
          );

          message.rows[0].reply = reply.rows[0];
        }
    
    const messageId = message.rows[0].id;
    
    if (attachments.length > 0) {
      for (const attachment of attachments) {
        await pool.query(
          `
          INSERT INTO message_attachments
          (message_id, file_url, file_type)
          VALUES ($1, $2, $3)
          `,
          [
            messageId,
            attachment.file_url,
            attachment.file_type,
          ]
        );
      }
    }
    
      res.json({
    ...message.rows[0],
    attachments,
  });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: "Server error"
    });

  }
};

export async function getMessages(req, res) {
  try {
    const { conversationId } = req.params;
    const userId = req.user.userId;
    const { cursor } = req.query;

    let query = `
    SELECT
      m.*,
      sender.username AS sender_name,

      COALESCE(
        (
          SELECT json_agg(mr.user_id)
          FROM message_reads mr
          WHERE mr.message_id = m.id
        ),
        '[]'
      ) AS read_by,

      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'file_url', ma.file_url,
              'file_type', ma.file_type
            )
          )
          FROM message_attachments ma
          WHERE ma.message_id = m.id
        ),
        '[]'
      ) AS attachments,

      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'user_id', rx.user_id,
              'reaction', rx.reaction
            )
          )
          FROM message_reactions rx
          WHERE rx.message_id = m.id
        ),
        '[]'
      ) AS reactions,

      (
        SELECT json_build_object(
          'id', reply.id,
          'content', reply.content,
          'sender_id', reply.sender_id,
          'sender_name', reply_sender.username,
          'type', reply.type
        )
        FROM messages reply
        JOIN users reply_sender
          ON reply_sender.id = reply.sender_id
        WHERE reply.id = m.reply_to
      ) AS reply

    FROM messages m

    JOIN users sender
      ON sender.id = m.sender_id

    WHERE m.conversation_id = $1
  `;

  const values = [conversationId];

  if (cursor) {
    query += ` AND m.created_at < $2`;
    values.push(cursor);
  }

  query += `
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT 50
  `;

  const messages = await pool.query(query, values);

  res.json(messages.rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

export async function addReaction(req, res) {
  try {
    const { id: messageId } = req.params;
    const { reaction } = req.body;
    const userId = req.user.userId;

    if (!reaction) {
      return res.status(400).json({
        message: "Reaction is required"
      });
    }

    const result = await pool.query(
      `
      INSERT INTO message_reactions
        (message_id, user_id, reaction)
      VALUES
        ($1, $2, $3)
      ON CONFLICT (message_id, user_id)
      DO UPDATE SET reaction = EXCLUDED.reaction
      RETURNING *
      `,
      [messageId, userId, reaction]
    );

    const io = req.app.get("io");

    io.emit("reaction_added", result.rows[0]);

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server error"
    });
  }
}


export async function removeReaction(req, res) {
  try {
    const { id: messageId } = req.params;
    const { reaction } = req.body;
    const userId = req.user.userId;

    await pool.query(
      `
      DELETE FROM message_reactions
      WHERE message_id = $1
        AND user_id = $2
        AND reaction = $3
      `,
      [messageId, userId, reaction]
    );

    const io = req.app.get("io");

    io.emit("reaction_removed", {
      message_id: messageId,
      user_id: userId,
      reaction: reaction
    });

    res.json({
      message: "Reaction removed"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server error"
    });
  }
}