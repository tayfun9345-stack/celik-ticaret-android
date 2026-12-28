import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version, x-retry-count, traceparent, tracestate, baggage",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });
  }

  try {
    const authorization = req.headers.get("Authorization") ?? "";
    // IMPORTANT: a single regex escape is required to strip the literal "Bearer " prefix.
    const jwt = authorization.replace(/^Bearer\s+/i, "");
    if (!jwt || jwt === authorization) {
      return Response.json({ error: "Oturum doğrulanamadı." }, { status: 401, headers: corsHeaders });
    }

    const { password } = await req.json();
    if (typeof password !== "string" || password.length < 12 || password.length > 128) {
      return Response.json({ error: "Şifre 12-128 karakter arasında olmalıdır." }, { status: 400, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      throw new Error("Supabase yönetici ortam değişkenleri eksik.");
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Platform JWT verification is disabled for this function because the project uses
    // asymmetric ES256 access tokens. Validate the bearer token against Supabase Auth here.
    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !authData.user) {
      return Response.json({ error: "Geçerli oturum bulunamadı." }, { status: 401, headers: corsHeaders });
    }

    const callerId = authData.user.id;
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("role, display_name")
      .eq("id", callerId)
      .maybeSingle();

    if (profileError || profile?.role !== "superadmin" || profile?.display_name !== "Tayfun") {
      return Response.json({ error: "Bu işlem yalnızca Tayfun süper yöneticisine açıktır." }, { status: 403, headers: corsHeaders });
    }

    if (authData.user.email !== "ozcan@celik-ticaret.invalid") {
      return Response.json({ error: "Hedef hesap doğrulanamadı." }, { status: 403, headers: corsHeaders });
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(callerId, { password });
    if (updateError) {
      return Response.json({ error: "Parola güncellenemedi." }, { status: 400, headers: corsHeaders });
    }

    return Response.json({ ok: true, message: "Tayfun hesabının parolası güncellendi." }, { headers: corsHeaders });
  } catch (error) {
    console.error("admin-set-own-password:", error);
    return Response.json({ error: "İşlem tamamlanamadı. Lütfen tekrar deneyin." }, { status: 500, headers: corsHeaders });
  }
});
