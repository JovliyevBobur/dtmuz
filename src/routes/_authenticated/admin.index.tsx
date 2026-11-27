import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions,useSuspenseQuery } from '@tanstack/react-query';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
const options = () => queryOptions({queryKey:['admin-stats'],queryFn:async()=>{const {data,error}=await supabase.rpc('admin_dashboard_stats');if(error) throw error;return data as Record<string,number|null>;}});
export const Route = createFileRoute('/_authenticated/admin/')({head:()=>pageHead('Admin paneli','Platformaning haqiqiy statistikasi.'),loader:({context})=>context.queryClient.ensureQueryData(options()),component:Admin});
function Admin(){const {data}=useSuspenseQuery(options());return <PageShell><p className="mb-3 text-xs text-accent-foreground">BOSHQARUV</p><h1 className="font-display text-3xl">Admin paneli</h1><p className="mt-3 text-muted-foreground">Platformaning joriy ko‘rsatkichlari.</p><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['users_total','Foydalanuvchilar'],['attempts_total','Imtihonlar'],['test_sets_active','Faol testlar'],['subjects_active','Faol fanlar'],['attempts_in_progress','Davom etmoqda'],['pending_review','Tekshiruv kutilmoqda'],['open_reports','Murojaatlar'],['avg_score','O‘rtacha ball']].map(([key,label])=><div key={key} className="rounded-lg border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-4 font-mono text-3xl">{key ? data[key] ?? '—':'—'}</p></div>)}</div><div className="mt-8"><Button asChild><Link to="/admin/tests">Testlarni boshqarish</Link></Button></div></PageShell>;}
