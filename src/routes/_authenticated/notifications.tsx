import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Bell, CheckCheck, Trash2, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { formatDate } from '@/lib/exam-data';
import { notificationOptions } from '@/lib/account-data';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { friendlyError } from '@/lib/errors';
export const Route = createFileRoute('/_authenticated/notifications')({ head: () => pageHead('Bildirishnomalar', 'Natijalar va hisobingizga tegishli xabarlar.'), loader: ({ context }) => context.queryClient.ensureQueryData(notificationOptions(context.user.id)), component: Notifications });
function Notifications() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(notificationOptions(user.id));
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const unread = data.filter(n => !n.read_at).length;
  async function refresh() { await Promise.all([qc.invalidateQueries({ queryKey: ['notifications', user.id] }), qc.invalidateQueries({ queryKey: ['cabinet', user.id] })]); }
  async function mark(id?: string) {
    setBusy(true);
    try {
      let request = supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null);
      if (id) request = request.eq('id', id);
      const { error } = await request; if (error) throw error;
      await refresh(); toast.success(id ? 'Xabar o‘qildi deb belgilandi.' : 'Barcha xabarlar o‘qildi.');
    } catch (error) { toast.error(friendlyError(error)); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    setBusy(true);
    try { const { error } = await supabase.from('notifications').delete().eq('id', id).eq('user_id', user.id); if (error) throw error; await refresh(); toast.success('Xabar o‘chirildi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(false); }
  }
  const visible = data.filter(n => filter === 'all' || !n.read_at);
  return <PageShell><div className="flex flex-wrap justify-between gap-4"><div><h1 className="font-display text-3xl">Bildirishnomalar</h1><p className="mt-3 text-sm text-muted-foreground">{unread} ta o‘qilmagan xabar</p></div><Button variant="outline" disabled={!unread || busy} onClick={() => mark()}><CheckCheck/>Barchasi o‘qildi</Button></div><Tabs value={filter} onValueChange={setFilter} className="mt-7"><TabsList><TabsTrigger value="all">Barchasi ({data.length})</TabsTrigger><TabsTrigger value="unread">O‘qilmagan ({unread})</TabsTrigger></TabsList></Tabs><div className="mt-5 divide-y border-y">{visible.length ? visible.map(n => <article key={n.id} className="flex gap-3 py-5 sm:gap-4"><Bell className={`mt-1 h-5 w-5 shrink-0 ${n.read_at ? 'text-muted-foreground' : 'text-primary'}`}/><div className="min-w-0 flex-1"><h2 className={`break-words font-semibold ${n.read_at ? 'text-muted-foreground' : ''}`}>{n.title}</h2><p className="mt-2 break-words text-sm text-muted-foreground">{n.body}</p><p className="mt-2 text-xs text-muted-foreground">{formatDate(n.created_at)}</p>{n.link?.startsWith('/results/') && <Button asChild variant="link" className="mt-2 px-0"><Link to="/results/$attemptId" params={{ attemptId: n.link.slice('/results/'.length) }} onClick={() => { if (!n.read_at) void mark(n.id); }}>Natijani ochish<ArrowUpRight/></Link></Button>}</div><div className="flex shrink-0 flex-col gap-1 sm:flex-row">{!n.read_at && <Button size="icon" variant="ghost" disabled={busy} title="O‘qildi deb belgilash" aria-label="O‘qildi deb belgilash" onClick={() => mark(n.id)}><CheckCheck/></Button>}<Button size="icon" variant="ghost" disabled={busy} title="Xabarni o‘chirish" aria-label="Xabarni o‘chirish" onClick={() => remove(n.id)}><Trash2/></Button></div></article>) : <div className="py-14 text-center"><Bell className="mx-auto mb-4 h-8 w-8 text-muted-foreground"/><p className="text-muted-foreground">{filter === 'unread' ? 'Barcha xabarlar o‘qilgan.' : 'Bildirishnomalar yo‘q.'}</p></div>}</div></PageShell>;
}
