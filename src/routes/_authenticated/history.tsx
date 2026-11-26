import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { AttemptList } from '@/components/app/attempt-list';
import { cabinetOptions } from '@/lib/exam-data';
export const Route = createFileRoute('/_authenticated/history')({ head: () => pageHead('Imtihonlar tarixi', 'Barcha urinishlaringiz va natijalaringiz.'), loader: ({ context }) => context.queryClient.ensureQueryData(cabinetOptions(context.user.id)), component: History });
function History() { const { user } = Route.useRouteContext(); const { data } = useSuspenseQuery(cabinetOptions(user.id)); const [filter,setFilter] = useState('all'); return <PageShell><h1 className="font-display text-3xl">Imtihonlar tarixi</h1><p className="mt-3 text-muted-foreground">Har bir urinish — o‘sish uchun imkoniyat.</p><div className="my-7 flex flex-wrap gap-2">{[['all','Barchasi'],['finished','Yakunlangan'],['active','Davom etayotgan']].map(([key,label]) => <Button key={key} variant={filter === key ? 'secondary':'ghost'} onClick={() => setFilter(key ?? 'all')}>{label}</Button>)}</div><AttemptList attempts={data.attempts.filter(a => filter === 'all' || (filter === 'active' ? a.status === 'in_progress' : ['submitted','auto_submitted'].includes(a.status)))}/></PageShell>; }
