import { Bell, CheckCheck, Megaphone, Trash2, X } from 'lucide-react';
import { type AnnouncementRecord, type NotificationRecord } from '../types';
import { formatDateTime } from '../utils/format';

interface Props {
  open: boolean;
  onClose: () => void;
  notifications: NotificationRecord[];
  announcements: AnnouncementRecord[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
}

export function NotificationDrawer({
  open,
  onClose,
  notifications,
  announcements,
  onMarkRead,
  onMarkAllRead,
  onDelete,
}: Props) {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white border-l border-slate-200 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#E50914]" />
            <h2 className="text-xl font-bold tracking-wide uppercase text-[#0F172A]">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="text-xs font-mono font-bold text-[#E50914] tabular-nums">
                ({unreadCount})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[38px] px-2.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:text-[#0F172A] hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {announcements.length > 0 && (
            <section className="p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase tracking-wide">
                <Megaphone className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Shop Offers &amp; Announcements</span>
              </div>
              <div className="space-y-2.5">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="text-[#E50914] font-bold capitalize">{a.type}</span>
                      <span className="tabular-nums">{formatDateTime(a.createdAt)}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A] font-sans">{a.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{a.message}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="p-4 space-y-3">
            <div className="text-xs font-bold text-slate-600 uppercase tracking-wide">
              Your Updates
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No personal notifications yet. Order updates, payment confirmations, and key
                deliveries will appear here.
              </p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.isRead && onMarkRead(n.id)}
                    className={`rounded-xl p-3.5 border transition-colors cursor-pointer ${
                      n.isRead
                        ? 'bg-white border-slate-200 opacity-75'
                        : 'bg-rose-50/50 border-[#E50914]/35'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="capitalize text-[#0F172A] font-semibold">{n.type}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDateTime(n.createdAt)}</span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0F172A] font-sans">{n.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(n.id);
                        }}
                        aria-label="Delete notification"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
