// Server-only authoritative Admin actions (DEF-01 remediation).
// Replaces direct browser-client mutations to protected tables (`profiles`, `user_roles`,
// `subscriptions`, `app_settings`) so Phase 03 strict RLS + trigger guards work reliably
// and self-role-escalation/demotion is unconditionally blocked on the server.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertServerAdmin(context: {
  supabase: { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }> };
  userId: string;
}) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: administrator role required");
}

export const adminAddCreditsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      targetUserId: z.string().uuid(),
      amount: z.number().int().min(1).max(100_000),
      reason: z.string().trim().max(240).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertServerAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cur, error: readErr } = await supabaseAdmin
      .from("profiles")
      .select("user_credits")
      .eq("id", data.targetUserId)
      .single();
    if (readErr) throw new Error(readErr.message);

    const prevBal = Number(cur?.user_credits ?? 0);
    const nextBal = prevBal + data.amount;
    const { error: upErr } = await supabaseAdmin
      .from("profiles")
      .update({ user_credits: nextBal } as never)
      .eq("id", data.targetUserId);
    if (upErr) throw new Error(upErr.message);

    // Best-effort audit entry in legacy credit_ledger for accountability.
    try {
      await supabaseAdmin.from("credit_ledger").insert({
        user_id: data.targetUserId,
        delta: data.amount,
        balance_after: nextBal,
        action: "admin_adjustment",
        description: data.reason || `Admin credit adjustment (+${data.amount}) by ${context.userId.slice(0, 8)}`,
      } as never);
    } catch {
      /* ignore optional legacy ledger table absence */
    }

    return { ok: true, previousBalance: prevBal, newBalance: nextBal };
  });

export const adminToggleRoleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      targetUserId: z.string().uuid(),
      makeAdmin: z.boolean(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertServerAdmin(context as never);
    if (data.targetUserId === context.userId) {
      throw new Error("SECURITY: Administrators cannot modify their own admin privileges.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: pErr } = await supabaseAdmin
      .from("profiles")
      .update({ is_admin: data.makeAdmin, role: data.makeAdmin ? "admin" : "user" } as never)
      .eq("id", data.targetUserId);
    if (pErr) throw new Error(pErr.message);

    if (data.makeAdmin) {
      await (supabaseAdmin.from("user_roles") as unknown as { insert: (v: unknown) => Promise<{ error: { message: string } | null }> })
        .insert({ user_id: data.targetUserId, role: "admin" });
    } else {
      await (supabaseAdmin.from("user_roles") as unknown as {
        delete: () => { eq: (c: string, v: string) => { eq: (c2: string, v2: string) => Promise<unknown> } };
      })
        .delete()
        .eq("user_id", data.targetUserId)
        .eq("role", "admin");
    }
    return { ok: true, makeAdmin: data.makeAdmin };
  });

export const adminCancelSubscriptionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      targetUserId: z.string().uuid(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertServerAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("subscriptions")
      .update({ status: "cancelled" } as never)
      .eq("user_id", data.targetUserId)
      .eq("status", "active");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSavePlanAccessFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      features: z.record(z.enum(["free", "starter", "creator", "pro"])),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertServerAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("app_settings")
      .upsert(
        {
          key: "plan_access",
          value: { features: data.features },
          updated_by: context.userId,
        } as never,
        { onConflict: "key" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGetErrorAndConfigDiagnosticsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertServerAdmin(context as never);
    const {
      defaultErrorIntelligenceRegistry,
      evaluateFeatureConfigHealth,
    } = await import("./production/error-intelligence");
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const envPresent: Record<string, boolean> = {
      SUPABASE_URL: Boolean(process.env.SUPABASE_URL),
      VITE_SUPABASE_URL: Boolean(process.env.VITE_SUPABASE_URL || metaEnv?.VITE_SUPABASE_URL),
      SUPABASE_PUBLISHABLE_KEY: Boolean(process.env.SUPABASE_PUBLISHABLE_KEY),
      VITE_SUPABASE_PUBLISHABLE_KEY: Boolean(
        process.env.VITE_SUPABASE_PUBLISHABLE_KEY || metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY,
      ),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      SUPABASE_SECRET_KEY: Boolean(process.env.SUPABASE_SECRET_KEY),
      OPENROUTER_API_KEY: Boolean(process.env.OPENROUTER_API_KEY),
      FAL_KEY: Boolean(process.env.FAL_KEY),
      RAZORPAY_KEY_ID: Boolean(process.env.RAZORPAY_KEY_ID),
      RAZORPAY_KEY_SECRET: Boolean(process.env.RAZORPAY_KEY_SECRET),
      RAZORPAY_WEBHOOK_SECRET: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      PIXABAY_API_KEY: Boolean(process.env.PIXABAY_API_KEY),
      YOUTUBE_API_KEY: Boolean(process.env.YOUTUBE_API_KEY),
      RENDER_WORKER_URL: Boolean(process.env.RENDER_WORKER_URL),
      RENDER_WORKER_TOKEN: Boolean(process.env.RENDER_WORKER_TOKEN),
    };
    return {
      configHealth: evaluateFeatureConfigHealth(envPresent),
      errorSummary: defaultErrorIntelligenceRegistry.summarizeDiagnostics(),
      groupedErrors: defaultErrorIntelligenceRegistry.listGrouped({ includeExpectedAuth: true }),
    };
  });
