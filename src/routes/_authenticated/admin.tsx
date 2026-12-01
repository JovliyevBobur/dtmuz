import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { BarChart3, BookOpen, ClipboardList, Users, Shield } from 'lucide-react';
import { adminAccessOptions } from '@/lib/admin-data';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/app/site-footer';

export const Route = createFileRoute('/_authenticated/admin')({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminAccessOptions(context.user.id)),
  component: AdminLayout,
});
function AdminLayout() {
  const { user } = Route.useRouteContext();
  const { data: access } = useSuspenseQuery(adminAccessOptions(user.id));
  if (!access.staff) return <PageShell><Shield className="mb-4 h-8 w-8 text-warning"/><h1 className="font-display text-2xl">Kirish cheklangan</h1><p className="mt-3 text-muted-foreground">Admin paneliga kirish uchun ruxsatingiz yo‘q.</p><Button asChild className="mt-5"><Link to="/dashboard">Kabinetga qaytish</Link></Button></PageShell>;
  const links = [
    { to: '/admin', label: 'Umumiy ko‘rinish', icon: BarChart3, allowed: true },
    { to: '/admin/tests', label: 'Testlar', icon: ClipboardList, allowed: access['tests.manage'] || access['tests.review'] },
    { to: '/admin/subjects', label: 'Fanlar', icon: BookOpen, allowed: access['subjects.manage'] },
    { to: '/admin/users', label: 'Foydalanuvchilar', icon: Users, allowed: access['users.view'] },
  ] as const;
  return <><div className="border-b bg-secondary/30"><nav aria-label="Admin bo‘limlari" className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4 py-3">{links.filter(link => link.allowed).map(link => <Button key={link.to} asChild variant="ghost" size="sm"><Link to={link.to} activeOptions={{ exact: true }} activeProps={{ className: 'bg-secondary text-foreground' }} className="text-muted-foreground"><link.icon className="h-4 w-4"/>{link.label}</Link></Button>)}</nav></div><Outlet/></>;
}
