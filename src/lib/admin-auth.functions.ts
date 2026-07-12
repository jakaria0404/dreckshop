import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const OWNER_EMAIL = "jbvai890@gmail.com";

const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  code: z.string().min(1),
});

function createKeySafeFetch(apiKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (
      (apiKey.startsWith("sb_publishable_") || apiKey.startsWith("sb_secret_")) &&
      headers.get("Authorization") === `Bearer ${apiKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", apiKey);
    return fetch(input, { ...init, headers });
  };
}

function createAuthClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error("Authentication is not configured yet.");
  }

  return createClient<Database>(supabaseUrl, publishableKey, {
    global: { fetch: createKeySafeFetch(publishableKey) },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

async function ensureOwnerRecords(userId: string, email: string | null | undefined) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ownerEmail = (email ?? OWNER_EMAIL).toLowerCase();

  const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
    id: userId,
    email: ownerEmail,
    full_name: "Dreck Shop Owner",
  });
  if (profileError) throw new Error(profileError.message);

  const roleRows = [
    { user_id: userId, role: "customer" as const },
    { user_id: userId, role: "owner" as const },
  ];

  const { error: roleError } = await supabaseAdmin
    .from("user_roles")
    .upsert(roleRows, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (roleError) throw new Error(roleError.message);
}

async function repairOrCreateOwnerAccount(email: string, password: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) throw new Error(listError.message);

  const existingOwner = usersData.users.find((user) => user.email?.toLowerCase() === email);

  if (existingOwner) {
    if (!existingOwner.email_confirmed_at) {
      const { error: confirmError } = await supabaseAdmin.auth.admin.updateUserById(existingOwner.id, {
        email_confirm: true,
      });
      if (confirmError) throw new Error(confirmError.message);
    }
    await ensureOwnerRecords(existingOwner.id, existingOwner.email);
    return;
  }

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Dreck Shop Owner" },
  });

  if (createError || !created.user) {
    throw new Error(createError?.message ?? "Owner account could not be created.");
  }

  await ensureOwnerRecords(created.user.id, created.user.email);
}

async function verifyStaffRole(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["owner", "admin"]);

  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

export const signInAdminAccess = createServerFn({ method: "POST" })
  .inputValidator((input) => adminLoginSchema.parse(input))
  .handler(async ({ data }) => {
    const expectedCode = process.env.ADMIN_ACCESS_CODE;
    if (!expectedCode) throw new Error("Admin secret code is not configured.");

    const email = data.email.trim().toLowerCase();
    const code = data.code.trim();

    if (code !== expectedCode) {
      throw new Error("Invalid admin secret code.");
    }

    const authClient = createAuthClient();
    let signIn = await authClient.auth.signInWithPassword({ email, password: data.password });

    if (signIn.error && email === OWNER_EMAIL) {
      await repairOrCreateOwnerAccount(email, data.password);
      signIn = await authClient.auth.signInWithPassword({ email, password: data.password });
    }

    if (signIn.error || !signIn.data.session || !signIn.data.user) {
      throw new Error("Invalid email or password. Check the password, then try again.");
    }

    const isStaff = await verifyStaffRole(signIn.data.user.id);
    if (!isStaff) {
      throw new Error("Access denied. This email is not an admin account.");
    }

    return {
      accessToken: signIn.data.session.access_token,
      refreshToken: signIn.data.session.refresh_token,
    };
  });

const createAdminSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().optional(),
});

export const createAdminAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => createAdminSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleErr } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "owner");
    if (roleErr) throw new Error(roleErr.message);
    if (!roles || roles.length === 0) throw new Error("Only the owner can create admin accounts.");

    const email = data.email.trim().toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: listed, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (listError) throw new Error(listError.message);

    let userId = listed.users.find((u) => u.email?.toLowerCase() === email)?.id;

    if (userId) {
      const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: data.password,
        email_confirm: true,
      });
      if (updErr) throw new Error(updErr.message);
    } else {
      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: data.password,
        email_confirm: true,
        user_metadata: { full_name: data.fullName || email.split("@")[0] },
      });
      if (createErr || !created.user) throw new Error(createErr?.message ?? "Failed to create user.");
      userId = created.user.id;
    }

    await supabaseAdmin.from("profiles").upsert({
      id: userId,
      email,
      full_name: data.fullName || email.split("@")[0],
    });

    const { error: grantErr } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role", ignoreDuplicates: true });
    if (grantErr) throw new Error(grantErr.message);

    return { ok: true, email };
  });