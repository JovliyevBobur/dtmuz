import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BulkTestImporter } from '@/components/app/bulk-test-importer';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { adminAccessOptions, subjectsOptions } from '@/lib/admin-data';

export const Route = createFileRoute('/_authenticated/admin/subject/$subjectId')({
  head: () => pageHead('Fan testlarini yuklash', 'Fan uchun 10 yoki 30 savol va javob kalitlarini bir martada yuklash.'),
  loader: async ({ context }) => {
    const access = await context.queryClient.ensureQueryData(adminAccessOptions(context.user.id));
    if (access['tests.manage']) await context.queryClient.ensureQueryData(subjectsOptions(context.user.id));
  },
  component: SubjectPage,
});
function SubjectPage() {
  const { user } = Route.useRouteContext();
  const { data: access } = useSuspenseQuery(adminAccessOptions(user.id));
  return access['tests.manage'] ? <SubjectTests userId={user.id}/> : <PageShell><h1 className="font-display text-2xl">Ruxsat yo‘q</h1></PageShell>;
}
function SubjectTests({ userId }: { userId: string }) {
  const { subjectId } = Route.useParams();
  const { data } = useSuspenseQuery(subjectsOptions(userId));
  const subject = data.subjects.find(s => s.id === subjectId);
  const qc = useQueryClient();
  const navigate = useNavigate();
  if (!subject) return <PageShell><h1 className="font-display text-2xl">Fan topilmadi</h1><Button asChild variant="outline" className="mt-5"><Link to="/admin/subjects">Fanlarga qaytish</Link></Button></PageShell>;
  const expected = subject.category === 'main' ? 30 : subject.compulsory_question_count;
  return <PageShell><Button asChild variant="ghost" className="mb-5 px-0"><Link to="/admin/subjects"><ArrowLeft/>Fanlar</Link></Button><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-display text-3xl break-words">{subject.name}</h1><p className="mt-3 text-sm text-muted-foreground">{subject.category === 'main' ? 'Asosiy fan' : 'Majburiy fan'} · {expected} ta savol</p></div><Button asChild variant="outline"><Link to="/admin/tests" search={{ subject: subject.id }}><ClipboardList/>Fan testlari</Link></Button></div>
    {subject.is_archived ? <p className="mt-6 text-warning">Bu fan arxivlangan.</p> : <BulkTestImporter key={subject.id} subjectId={subject.id} expected={expected} onSaved={async id => {
      await Promise.all([qc.invalidateQueries({ queryKey: ['admin-subjects', userId] }), qc.invalidateQueries({ queryKey: ['admin-tests'] }), qc.invalidateQueries({ queryKey: ['readiness'] })]);
      await navigate({ to: '/admin/tests', search: { set: id, subject: subject.id } });
    }}/>}
  </PageShell>;
}