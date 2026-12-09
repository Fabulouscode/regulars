export const dateShort = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const dateTime = (ms: number) => new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
export const time = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
export const first = (name: string) => name.trim().split(/\s+/)[0];
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export const KIND_LABEL: Record<string, string> = {
  welcome: 'Welcome offer', feedback: 'Feedback request', reminder: '7-day reminder', visit: 'Visit thank-you',
  friend_unlock: 'Bring-a-friend unlocked', friend_welcome: 'Invited friend joined', friend_joined: 'Friend joined', campaign: 'Campaign',
  reply: 'Replied', staff_reply: 'Staff replied', stop_ack: 'Unsubscribed from offers', start_ack: 'Resubscribed to offers',
};
export const kindLabel = (k: string) => KIND_LABEL[k] ?? (k.startsWith('friend_visited') ? 'Friend visited · reward sent' : k.startsWith('birthday_soon') ? 'Birthday offer' : k.startsWith('birthday') ? 'Birthday greeting' : k);
