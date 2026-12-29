import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const SIGN_EXPIRY = 60 * 10; // Bounded ten-minute display URL; unpublishing does not issue new URLs

export async function withSignedUrls<T extends { image_path: string }>(
  client: SupabaseClient<Database>,
  rows: T[],
): Promise<Array<T & { signedUrl: string | null }>> {
  if (rows.length === 0) return [];
  const paths = rows.map((r) => r.image_path);
  const { data, error } = await client.storage.from("gallery").createSignedUrls(paths, SIGN_EXPIRY);
  if (error) throw new Error(error.message);
  const urlByPath = new Map(data?.map((d) => [d.path ?? "", d.signedUrl]) ?? []);
  return rows.map((r) => ({ ...r, signedUrl: urlByPath.get(r.image_path) ?? null }));
}

