import { supabaseAdmin } from '../config/supabase.js';

let ioInstance = null;

export function setSocketIO(io) {
  ioInstance = io;
}

export function getSocketIO() {
  return ioInstance;
}

export async function createNotification({
  userId,
  type,
  title,
  body = '',
  link = '',
  metadata = {},
}) {
  if (!userId || !type || !title) return null;

  const { data, error } = await supabaseAdmin
    .from('notifications')
    .insert({
      user_id: userId,
      type,
      title,
      body,
      link,
      metadata,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[Notification Error]', error.message);
    return null;
  }

  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit('notification:new', data);
  }

  return data;
}
