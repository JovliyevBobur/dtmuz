import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function StorageImage({ path, alt, className }: { path: string | null | undefined; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    supabase.storage.from("question-assets").createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl ?? null));
  }, [path]);
  if (!path || !url) return null;
  return <img src={url} alt={alt} className={className ?? "max-h-72 rounded-md border"} loading="lazy" />;
}
