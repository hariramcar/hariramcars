'use client';
import { useEffect, useState } from 'react';
import { Bell, Send, Users, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

export default function AdminNotificationsPage() {
  const [title, setTitle] = useState('Hariram Motors 🚗');
  const [body, setBody] = useState('');
  const [count, setCount] = useState(null);
  const [countError, setCountError] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');

  const loadCount = () => {
    setCountError(false);
    api.get('/notifications/count')
      .then(r => setCount(r.data.count))
      .catch(() => { setCount(null); setCountError(true); });
  };
  useEffect(loadCount, []);

  const empty = !title.trim() || !body.trim();

  async function send() {
    if (empty || sending) return;
    setSending(true); setMsg('');
    try {
      const r = await api.post('/notifications/send', { title: title.trim(), body: body.trim(), url: '/catalog' });
      setMsg(`Sent to ${r.data.sent} customers ✅`);
      toast.success(`Sent to ${r.data.sent} customers`);
      setBody(''); setConfirming(false);
    } catch (e) {
      const m = e.response?.data?.error || 'Failed to send — please retry';
      setMsg(m); toast.error(m);
    } finally { setSending(false); }
  }

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Bell size={22} className="text-purple-400" /> Push Notifications</h1>
        <p className="text-sm text-gray-400 mt-1">Send a message to customers who allowed notifications on the website.</p>
      </div>

      <div className="bg-[#12121a] border border-white/5 rounded-2xl p-4 sm:p-5 space-y-4">
        <p className="flex items-center gap-2 text-sm text-gray-300">
          <Users size={16} className="text-purple-400" />
          {countError
            ? <span className="text-red-300">⚠ Could not load subscriber count. <button onClick={loadCount} className="font-bold underline">Retry</button></span>
            : <>Subscribed customers: <strong className="text-white">{count ?? 'Loading…'}</strong></>}
        </p>

        <div>
          <label className="text-xs font-semibold text-gray-400">Title</label>
          <input value={title} onChange={e => { setTitle(e.target.value); setConfirming(false); }} maxLength={80}
            className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-purple-500" placeholder="Title" />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-400">Message</label>
          <textarea value={body} onChange={e => { setBody(e.target.value); setConfirming(false); }} maxLength={240} rows={3}
            className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-purple-500" placeholder="Message for customers…" />
          <p className="text-[11px] text-gray-500 mt-1">{body.length}/240</p>
        </div>

        {confirming ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3">
            <p className="text-sm text-amber-200 flex gap-2"><AlertTriangle size={16} className="shrink-0 mt-0.5" />
              Send to {count ?? 'all'} subscribed customers?<br /><strong>{title}</strong><br />{body}</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirming(false)} disabled={sending} className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm font-bold text-gray-300">Cancel</button>
              <button onClick={send} disabled={sending || empty} className="flex-1 py-2.5 rounded-xl bg-purple-600 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2">
                <Send size={15} /> {sending ? 'Sending…' : 'Yes, Send'}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} disabled={empty}
            className="w-full py-3 rounded-xl bg-purple-600 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-2">
            <Send size={16} /> Send to All{empty ? ' (write message first)' : ''}
          </button>
        )}
        {msg && <p className="text-sm text-gray-300">{msg}</p>}
        <p className="text-xs text-gray-500">Daily 1 random fun message auto-sends after 11 AM IST.</p>
      </div>
    </div>
  );
}
