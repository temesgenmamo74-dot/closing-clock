import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { paymentDeleteSchema, paymentSchema, userDeleteSchema, userEditSchema } from "@/lib/admin-rules";
import { phoneToEmail } from "@/lib/phone";
import { sourceSchema, sourceEditSchema } from "@/lib/source-rules";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!isAdmin) throw new Error("Forbidden");
}

export const adminRecordPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => paymentSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.rpc("record_admin_payment", {
      _id: data.id, _user_id: data.userId, _days: data.days,
      _amount: data.amount, _note: data.note,
    });
    if (error) throw new Error("ክፍያው አልተመዘገበም፤ እንደገና ይሞክሩ።");
    return { ok: true };
  });

export const adminDeletePayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => paymentDeleteSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    // One database call removes the record and, when asked, the access it gave.
    const { data: removed, error } = await context.supabase.rpc("delete_admin_payment", { _id: data.id, _reduce_access: data.reduceAccess });
    if (error) throw new Error("ክፍያው አልተሰረዘም፤ እንደገና ይሞክሩ።");
    return { ok: true, removed: removed === true };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => userDeleteSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    if (data.id === context.userId) throw new Error("የራስዎን አካውንት መሰረዝ አይችሉም።");
    const { data: targetIsAdmin } = await context.supabase.rpc("has_role", { _user_id: data.id, _role: "admin" });
    if (targetIsAdmin) throw new Error("የአስተዳዳሪ አካውንት መሰረዝ አይቻልም።");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.id);
    if (error) throw new Error("ተጠቃሚው አልተሰረዘም፤ እንደገና ይሞክሩ።");
    await supabaseAdmin.from("saved_tenders").delete().eq("user_id", data.id);
    return { ok: true };
  });

export const adminUpdateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => userEditSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: old, error: readError } = await supabaseAdmin.from("profiles").select("phone,full_name").eq("id", data.id).single();
    if (readError || !old) throw new Error("ተጠቃሚው አልተገኘም");
    const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(data.id, {
      email: phoneToEmail(data.phone), email_confirm: true,
      user_metadata: { phone: data.phone, full_name: data.name },
    });
    if (authError) throw new Error("ለውጡ አልተሳካም፤ ስልኩ በሌላ ተጠቃሚ መመዝገቡን ያረጋግጡ።");
    const { error } = await supabaseAdmin.from("profiles").update({ phone: data.phone, full_name: data.name }).eq("id", data.id);
    if (error) {
      await supabaseAdmin.auth.admin.updateUserById(data.id, { email: phoneToEmail(old.phone), email_confirm: true, user_metadata: { phone: old.phone, full_name: old.full_name } });
      throw new Error("ለውጡ አልተቀመጠም፤ እንደገና ይሞክሩ።");
    }
    // Change the password last: it cannot be restored if a profile write fails.
    if (data.password) {
      const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(data.id, { password: data.password });
      if (passwordError) throw new Error("ስምና ስልክ ተቀምጠዋል፤ የይለፍ ቃሉ ግን አልተቀየረም። ቢያንስ 6 ፊደል ያለው ጠንካራ የይለፍ ቃል በማስገባት እንደገና ይሞክሩ።");
    }
    return { ok: true, passwordChanged: Boolean(data.password) };
  });
export const runCollectorNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { runCollector } = await import("@/lib/collector.server");
    return runCollector(2);
  });

export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { name: string; phone: string; password: string; paidDays: number }) => {
    if (!/^0[79]\d{8}$/.test(i.phone)) throw new Error("ትክክለኛ ስልክ ቁጥር ያስገቡ");
    if (!i.password || i.password.length < 6) throw new Error("የይለፍ ቃል ቢያንስ 6 ፊደል");
    return { ...i, name: i.name.slice(0, 100), paidDays: Math.max(0, Math.min(3650, i.paidDays | 0)) };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: `${data.phone}@phone.tender-app.local`,
      password: data.password,
      email_confirm: true,
      user_metadata: { phone: data.phone, full_name: data.name },
    });
    if (error) throw new Error(/already/i.test(error.message) ? "ይህ ቁጥር ተመዝግቧል" : error.message);
    if (data.paidDays > 0 && created.user) {
      await supabaseAdmin
        .from("profiles")
        .update({ paid_until: new Date(Date.now() + data.paidDays * 86_400_000).toISOString() })
        .eq("id", created.user.id);
    }
    return { ok: true };
  });

export const adminSaveSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => sourceSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("sources").insert(data);
    if (error) throw new Error("ምንጩ አልተቀመጠም።");
    return { ok: true };
  });

export const adminEditSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => sourceEditSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...source } = data;
    const { error } = await context.supabase.from("sources").update({ ...source, last_run_at: null, last_error: null }).eq("id", id);
    if (error) throw new Error("ምንጩ አልተስተካከለም።");
    return { ok: true };
  });
