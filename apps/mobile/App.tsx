import * as WebBrowser from "expo-web-browser";
import { StatusBar } from "expo-status-bar";
import * as Linking from "expo-linking";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { createSessionFromUrl } from "./lib/auth/sessionFromUrl";
import {
  getMagicLinkRedirectUri,
  logMagicLinkRedirectUriOnce,
} from "./lib/auth/redirect";
import { createMobileClient } from "./lib/supabase";

WebBrowser.maybeCompleteAuthSession();

export default function App() {
  const url = Linking.useURL();
  const processedUrls = useRef(new Set<string>());
  const [session, setSession] = useState<Session | null | undefined>(
    undefined,
  );
  const [configError, setConfigError] = useState<string | null>(null);
  const [client, setClient] = useState<ReturnType<
    typeof createMobileClient
  > | null>(null);
  const [email, setEmail] = useState("");
  const [sendState, setSendState] = useState<"idle" | "sending" | "sent">(
    "idle",
  );
  const [sendError, setSendError] = useState<string | null>(null);
  const [deepLinkError, setDeepLinkError] = useState<string | null>(null);

  useEffect(() => {
    logMagicLinkRedirectUriOnce();
  }, []);

  useEffect(() => {
    try {
      const c = createMobileClient();
      setClient(c);
      setConfigError(null);
      void c.auth.getSession().then(({ data: { session: s } }) => {
        setSession(s);
      });
      const {
        data: { subscription },
      } = c.auth.onAuthStateChange((_event, s) => {
        setSession(s);
      });
      return () => subscription.unsubscribe();
    } catch (e) {
      setConfigError(e instanceof Error ? e.message : "Supabase config error");
      setSession(null);
      setClient(null);
    }
  }, []);

  const handleIncomingUrl = useCallback(
    async (incoming: string) => {
      if (!client) {
        return;
      }
      if (processedUrls.current.has(incoming)) {
        return;
      }
      const looksLikeAuth =
        incoming.includes("code=") ||
        incoming.includes("access_token=") ||
        incoming.includes("refresh_token=");
      if (!looksLikeAuth) {
        return;
      }
      processedUrls.current.add(incoming);
      setDeepLinkError(null);
      try {
        await createSessionFromUrl(client, incoming);
      } catch (err) {
        processedUrls.current.delete(incoming);
        setDeepLinkError(
          err instanceof Error ? err.message : "Could not complete sign-in",
        );
      }
    },
    [client],
  );

  useEffect(() => {
    if (url) {
      void handleIncomingUrl(url);
    }
  }, [url, handleIncomingUrl]);

  async function sendMagicLink() {
    if (!client) {
      return;
    }
    setSendState("sending");
    setSendError(null);
    const redirectTo = getMagicLinkRedirectUri();
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    if (error) {
      setSendState("idle");
      setSendError(error.message);
      return;
    }
    setSendState("sent");
  }

  async function signOut() {
    if (!client) {
      return;
    }
    setDeepLinkError(null);
    processedUrls.current.clear();
    await client.auth.signOut();
  }

  if (configError) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Load Vault</Text>
        <Text style={styles.subtitle}>{configError}</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (session === undefined || !client) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#18181b" />
        <Text style={styles.hint}>Loading…</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (session?.user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Load Vault</Text>
        <Text style={styles.subtitle}>Signed in as {session.user.email}</Text>
        <Pressable
          onPress={() => void signOut()}
          style={({ pressed }) => [
            styles.button,
            styles.buttonSecondary,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.buttonSecondaryText}>Sign out</Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Load Vault</Text>
      <Text style={styles.subtitle}>
        Enter your email. We&apos;ll send a magic link that opens this app.
        In dev, check the Metro console for the exact redirect URL to add in
        Supabase.
      </Text>

      {deepLinkError ? (
        <Text style={styles.error}>{deepLinkError}</Text>
      ) : null}
      {sendError ? <Text style={styles.error}>{sendError}</Text> : null}

      {sendState === "sent" ? (
        <Text style={styles.success}>
          Check your email and tap the link to finish signing in.
        </Text>
      ) : (
        <>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor="#a1a1aa"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Pressable
            onPress={() => void sendMagicLink()}
            disabled={sendState === "sending" || !email.trim()}
            style={({ pressed }) => [
              styles.button,
              styles.buttonPrimary,
              (sendState === "sending" || !email.trim()) && styles.buttonDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.buttonPrimaryText}>
              {sendState === "sending" ? "Sending…" : "Send magic link"}
            </Text>
          </Pressable>
        </>
      )}

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
    marginBottom: 12,
    color: "#18181b",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: "#52525b",
    maxWidth: 340,
    marginBottom: 20,
  },
  hint: {
    marginTop: 12,
    fontSize: 14,
    color: "#71717a",
  },
  input: {
    width: "100%",
    maxWidth: 340,
    height: 48,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: "#fff",
    color: "#18181b",
    marginBottom: 12,
  },
  button: {
    width: "100%",
    maxWidth: 340,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPrimary: {
    backgroundColor: "#18181b",
  },
  buttonPrimaryText: {
    color: "#fafafa",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonSecondary: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    backgroundColor: "#fff",
  },
  buttonSecondaryText: {
    color: "#18181b",
    fontSize: 15,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  error: {
    color: "#b91c1c",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 12,
    maxWidth: 340,
  },
  success: {
    color: "#15803d",
    fontSize: 15,
    textAlign: "center",
    maxWidth: 340,
  },
});
