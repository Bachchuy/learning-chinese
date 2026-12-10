import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getAuthenticatedUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

export async function requireUserId(): Promise<string> {
  const id = await getAuthenticatedUserId();
  if (!id) throw new Error("Vui lòng đăng nhập để lưu tiến độ học.");
  return id;
}
