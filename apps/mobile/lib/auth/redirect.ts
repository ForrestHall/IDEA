import { makeRedirectUri } from "expo-auth-session";

/** Use as emailRedirectTo for magic link; add this exact URL in Supabase → Auth → Redirect URLs. */
export function getMagicLinkRedirectUri(): string {
  return makeRedirectUri({
    scheme: "loadvault",
    path: "auth/callback",
  });
}

let loggedRedirectUri = false;

/** Logs the redirect URI once in dev (Expo Go uses an exp://… URL; dev builds use loadvault://…). */
export function logMagicLinkRedirectUriOnce(): void {
  if (!__DEV__ || loggedRedirectUri) {
    return;
  }
  loggedRedirectUri = true;
  const uri = getMagicLinkRedirectUri();
  // eslint-disable-next-line no-console -- intentional onboarding hint for Supabase dashboard
  console.log(
    "[Load Vault] Add this URL to Supabase → Authentication → URL Configuration → Redirect URLs:\n",
    uri,
  );
}
