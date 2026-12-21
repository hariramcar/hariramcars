'use client';

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const PAY_BADGE = {
  paid: 'bg-green-500/15 text-green-400',
  pending: 'bg-amber-500/15 text-amber-400',
  failed: 'bg-red-500/15 text-red-400',
  refunded: 'bg-gray-500/20 text-gray-300',
};
const FUL_BADGE = {
  new: 'bg-purple-500/15 text-purple-300',
  processing: 'bg-blue-500/15 text-blue-400',
  ready: 'bg-teal-500/15 text-teal-300',
  delivered: 'bg-green-500/15 text-green-400',
  unavailable: 'bg-red-500/15 text-red-400',
};

export default function AdminServiceHistory() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [payFilter, setPayFilter] = useState('');
  const [fulFilter, setFulFilter] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);
  const [notes, setNotes] = useState({});
  const [uploadingId, setUploadingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, o] = await Promise.all([
        api.get('/service-history/admin/stats'),
        api.get('/service-history/admin/orders', {
          params: { search, paymentStatus: payFilter, fulfilmentStatus: fulFilter, limit: 100 },
        }),
      ]);
      setStats(s.data);
      setOrders(o.data.orders || []);
      setPriceInput(String(s.data.price));
    } catch {
      toast.error('Could not load service history orders');
    } finally {
      setLoading(false);
    }
  }, [search, payFilter, fulFilter]);

  useEffect(() => {
    const t = setTimeout(load, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const updateOrder = async (id, patch, msg) => {
    try {
      const { data } = await api.put(`/service-history/admin/orders/${id}`, patch);
      setOrders((prev) => prev.map((o) => (o._id === id ? data : o)));
      toast.success(msg || 'Order updated');
      load();
    } catch (e) {
      toast.error(e?.response?.data?.error || 'Update failed');
    }
  };

  const uploadReport = async (order, file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') { toast.error('Only PDF allowed'); return; }
    setUploadingId(order._id);
    try {
      const fd = new FormData();
      fd.append('report', file);
      const { data } = await api.post(`/service-history/admin/orders/${order._id}/report`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? data.order : o)));
      toast.success('Report uploaded — order marked Ready');
      load();
    } catch (e) {
      toast.error(e?.response?.data?.error || 'Upload failed');
    } finally {
      setUploadingId(null);
    }
  };

  const whatsappCustomer = async (order) => {
    let linkLine = '';
    if (order.reportKey) {
      try {
        const { data } = await api.get(`/service-history/admin/orders/${order._id}/download-link`);
        linkLine = `\nDownload your report PDF: ${API_URL}${data.downloadPath}`;
      } catch { /* link optional */ }
    }
    const text =
      `Hello ${order.name}, your Vehicle Service History Report for ${order.regNumber} ` +
      `(Order ${order.orderId}) is ready from Hariram Motors.${linkLine}\nThank you!`;
    window.open(`https://wa.me/91${order.mobile}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const savePrice = async () => {
    const price = Math.round(Number(priceInput));
    if (!price || price < 49 || price > 4999) { toast.error('Price must be ₹49–₹4,999'); return; }
    setSavingPrice(true);
    try {
      await api.put('/service-history/admin/price', { price });
      toast.success(`Report price updated to ₹${price}`);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.error || 'Price update failed');
    } finally {
      setSavingPrice(false);
    }
  };

  const deleteOrder = async (order) => {
    setDeletingId(order._id);
    try {
      await api.delete(`/service-history/admin/orders/${order._id}`);
      toast.success('Order deleted');
      setConfirmDeleteId(null);
      load();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  const statCards = stats ? [
    ['Today Orders', stats.todayOrders],
    ['Total Revenue (Paid)', `₹${Number(stats.revenue).toLocaleString('en-IN')}`],
    ['Pending Fulfilment', stats.pendingFulfilment],
    ['Delivered', stats.delivered],
  ] : [];

  const selectClass = 'bg-[#12121a] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-purple-500 min-w-0';

  return (
    <div className="max-w-[1400px] mx-auto">
      <h1 className="text-2xl font-black text-white mb-1">Service History Orders</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-6">
        Paid vehicle service history reports from hariramcars.com/vehicle-service-history-check
      </p>

      {stats && !stats.razorpayConfigured && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-2xl px-5 py-4 text-sm mb-6">
          <strong>Razorpay not configured.</strong> Customers can order and pay via WhatsApp fallback.
          Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET on the website backend (Render)
          to activate online payment.
        </div>
      )}
      {stats?.razorpayConfigured && !stats.webhookConfigured && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-2xl px-5 py-4 text-sm mb-6">
          Razorpay keys are set, but <strong>RAZORPAY_WEBHOOK_SECRET</strong> is missing — set the webhook in Razorpay
          Dashboard to <code>/api/service-history/webhook</code> for reliable payment confirmation.
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map(([label, value]) => (
          <div key={label} className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl p-5">
            <p className="text-xs text-[var(--color-text-muted)] font-semibold uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-black text-white mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl p-5 mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5">Report price (₹ incl. GST)</label>
          <input type="number" min="49" max="4999" value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)} className={`${selectClass} w-32`} />
        </div>
        <button onClick={savePrice} disabled={savingPrice}
          className="bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-bold px-5 py-2.5 rounded-xl text-sm">
          {savingPrice ? 'Saving…' : 'Save Price'}
        </button>
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5">Search reg / mobile / order ID / name</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. GJ05 or HM-SH-"
            className={`${selectClass} w-full`} />
        </div>
        <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className={selectClass}>
          <option value="">All payments</option>
          {['pending', 'paid', 'failed', 'refunded'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={fulFilter} onChange={(e) => setFulFilter(e.target.value)} className={selectClass}>
          <option value="">All fulfilment</option>
          {['new', 'processing', 'ready', 'delivered', 'unavailable'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl p-10 text-center text-[var(--color-text-secondary)]">
          No orders yet. Share the page link to start getting orders.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o._id} className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl p-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
                <span className="font-black text-white tracking-wide">{o.regNumber}</span>
                <span className="text-sm text-purple-300 font-bold">{o.orderId}</span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${PAY_BADGE[o.paymentStatus]}`}>{o.paymentStatus}</span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${FUL_BADGE[o.fulfilmentStatus]}`}>{o.fulfilmentStatus}</span>
                <span className="text-sm font-bold text-white">₹{o.amount}</span>
                <span className="text-xs text-[var(--color-text-muted)] ml-auto">
                  {new Date(o.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </span>
              </div>
              <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                {o.name} · <a href={`tel:+91${o.mobile}`} className="text-purple-300 font-semibold">{o.mobile}</a>
                {o.email ? ` · ${o.email}` : ''}
                {o.reportFileName ? ` · Report: ${o.reportFileName}` : ''}
              </p>
              <div className="flex flex-wrap gap-2 items-center">
                <select value={o.fulfilmentStatus}
                  onChange={(e) => updateOrder(o._id, { fulfilmentStatus: e.target.value }, 'Status updated')}
                  className={selectClass}>
                  {['new', 'processing', 'ready', 'delivered', 'unavailable'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <label className="bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold px-4 py-2.5 rounded-xl text-sm cursor-pointer">
                  {uploadingId === o._id ? 'Uploading…' : o.reportKey ? 'Replace Report PDF' : 'Upload Report PDF'}
                  <input type="file" accept="application/pdf" className="hidden"
                    onChange={(e) => { uploadReport(o, e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                <button onClick={() => whatsappCustomer(o)}
                  className="bg-[#25D366] hover:bg-[#1fb857] text-black font-bold px-4 py-2.5 rounded-xl text-sm">
                  WhatsApp Customer
                </button>
                {o.paymentStatus !== 'paid' && (
                  <button onClick={() => updateOrder(o._id, { paymentStatus: 'paid' }, 'Marked paid')}
                    className="bg-green-600/20 hover:bg-green-600/30 text-green-300 font-bold px-4 py-2.5 rounded-xl text-sm">
                    Mark Paid
                  </button>
                )}
                {o.paymentStatus === 'paid' && (
                  <button onClick={() => updateOrder(o._id, { paymentStatus: 'refunded' }, 'Marked refunded')}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-bold px-4 py-2.5 rounded-xl text-sm">
                    Mark Refunded
                  </button>
                )}
                {confirmDeleteId === o._id ? (
                  <>
                    <button onClick={() => deleteOrder(o)} disabled={deletingId === o._id}
                      className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold px-4 py-2.5 rounded-xl text-sm">
                      {deletingId === o._id ? 'Deleting…' : 'Confirm delete'}
                    </button>
                    <button onClick={() => setConfirmDeleteId(null)} disabled={deletingId === o._id}
                      className="bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold px-4 py-2.5 rounded-xl text-sm">
                      Cancel
                    </button>
                  </>
                ) : (
                  <button onClick={() => setConfirmDeleteId(o._id)}
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold px-4 py-2.5 rounded-xl text-sm">
                    Delete
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <input value={notes[o._id] ?? o.adminNotes ?? ''}
                  onChange={(e) => setNotes({ ...notes, [o._id]: e.target.value })}
                  placeholder="Admin notes (provider, refund ref, etc.)"
                  className={`${selectClass} flex-1 min-w-[220px]`} />
                <button onClick={() => updateOrder(o._id, { adminNotes: notes[o._id] ?? o.adminNotes ?? '' }, 'Notes saved')}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold px-4 py-2.5 rounded-xl text-sm">
                  Save Notes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
