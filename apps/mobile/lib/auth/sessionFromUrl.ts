import * as QueryParams from "expo-auth-session/build/QueryParams";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Completes Supabase email magic link flow when the app opens with a redirect URL
 * (tokens in hash and/or ?code= for PKCE).
 */
export async function createSessionFromUrl(
  supabase: SupabaseClient,
  url: string,
): Promise<void> {
  const { params, errorCode } = QueryParams.getQueryParams(url);
  if (errorCode) {
    throw new Error(errorCode);
  }

  const code = params.code;
  const access_token = params.access_token;
  const refresh_token = params.refresh_token;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      throw error;
    }
    return;
  }

  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });
    if (error) {
      throw error;
    }
  }
}
