import { createClient } from "@supabase/supabase-js";

export function createAdminSupabaseClient() {
  const config = useRuntimeConfig();
  const url = config.public.supabaseUrl;
  const secretKey = config.supabaseSecretKey;

  if (!url || !secretKey) {
    throw createError({
      statusCode: 500,
      statusMessage: "尚未設定 Supabase 管理金鑰",
    });
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
