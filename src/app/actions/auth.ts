"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Generic message — prevents email enumeration via Supabase error details
    redirect(`/sign-in?error=${encodeURIComponent("Invalid email or password.")}`);
  }

  redirect("/dashboard");
}

export async function signUp(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  if (error) {
    redirect(`/sign-up?error=${encodeURIComponent("Could not create account. Try a different email or contact support.")}`);
  }

  redirect("/sign-up?message=Check your email to confirm your account");
}

export async function devLogin() {
  if (process.env.NODE_ENV !== "development") redirect("/sign-in");

  const email = "dev@local.test";
  const password = "devtest123";
  const supabase = await createClient();

  // Try existing account first
  const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
  if (!signInErr) redirect("/dashboard");

  // First run — create the account (requires email confirmation disabled in Supabase)
  const { error: signUpErr } = await supabase.auth.signUp({ email, password });
  if (signUpErr) redirect(`/sign-in?error=${encodeURIComponent(signUpErr.message)}`);

  const { error: signInErr2 } = await supabase.auth.signInWithPassword({ email, password });
  if (signInErr2) {
    redirect(`/sign-in?error=${encodeURIComponent("Disable email confirmation in Supabase → Auth → Providers → Email")}`);
  }

  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
