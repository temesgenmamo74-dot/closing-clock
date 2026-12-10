import { useState } from "react";
import { KeyRound, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { passwordChangeSchema } from "@/lib/account-rules";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const field = "h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary";
const empty = { current: "", next: "", confirm: "" };

/** Lets the signed-in person (customer or admin) change their own password. */
export function ChangePassword({ className = "", label = "የይለፍ ቃል ቀይር", hint = "" }: { className?: string; label?: string; hint?: string }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const [form, setForm] = useState(empty), [error, setError] = useState(""), [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const parsed = passwordChangeSchema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "መረጃውን ያስተካክሉ።");
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) return setError("እባክዎ እንደገና ይግቡ።");
      const { error: wrong } = await supabase.auth.signInWithPassword({ email: user.email, password: parsed.data.current });
      if (wrong) return setError("የአሁኑ የይለፍ ቃል ትክክል አይደለም።");
      const { error: failed } = await supabase.auth.updateUser({ password: parsed.data.next, current_password: parsed.data.current });
      if (failed) return setError("የይለፍ ቃሉ አልተቀየረም፤ ሌላ የይለፍ ቃል በማስገባት እንደገና ይሞክሩ።");
      setForm(empty); setDone(true);
    } finally { setBusy(false); }
  }

  return <>
    <Button type="button" variant="outline" size="sm" className={className} onClick={() => { setForm(empty); setError(""); setDone(false); setOpen(true); }}>
      <KeyRound />{label}
    </Button>
    <Dialog open={open} onOpenChange={o => { if (!o && !busy) setOpen(false); }}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription>የራስዎን የመግቢያ የይለፍ ቃል ይቀይሩ።{hint && ` ${hint}`}</DialogDescription>
        {done ? <div className="space-y-4">
          <p role="status" className="rounded-lg border bg-muted p-3 text-sm">የይለፍ ቃልዎ ተቀይሯል። ከዚህ በኋላ በአዲሱ ይግቡ።</p>
          <Button type="button" onClick={() => setOpen(false)}>ዝጋ</Button>
        </div> : <form className="space-y-4" onSubmit={submit}>
          <label className="block space-y-2 text-sm">የአሁኑ የይለፍ ቃል<input aria-label="የአሁኑ የይለፍ ቃል" required type="password" autoComplete="current-password" disabled={busy} className={field} value={form.current} onChange={e => setForm({ ...form, current: e.target.value })} /></label>
          <label className="block space-y-2 text-sm">አዲስ የይለፍ ቃል<input aria-label="አዲስ የይለፍ ቃል" required minLength={6} type="password" autoComplete="new-password" disabled={busy} className={field} value={form.next} onChange={e => setForm({ ...form, next: e.target.value })} /><span className="block text-xs text-muted-foreground">ቢያንስ 6 ፊደል።</span></label>
          <label className="block space-y-2 text-sm">አዲሱን ይድገሙ<input aria-label="አዲሱን የይለፍ ቃል ይድገሙ" required type="password" autoComplete="new-password" disabled={busy} className={field} value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy}><Save />አስቀምጥ</Button>
        </form>}
      </DialogContent>
    </Dialog>
  </>;
}
