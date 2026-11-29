import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function ProfileAvatar({ path }: { path: string | null }) {
  const [image, setImage] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    let live = true;
    if (!path) return;
    supabase.storage.from('avatars').createSignedUrl(path, 900).then(({ data }) => {
      if (live && data) setImage({ path, url: data.signedUrl });
    });
    return () => { live = false; };
  }, [path]);
  return <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full border bg-secondary text-muted-foreground">
    {path && image?.path === path ? <img src={image.url} alt="Profil rasmi" className="h-full w-full object-cover"/> : <UserRound className="h-10 w-10"/>}
  </div>;
}