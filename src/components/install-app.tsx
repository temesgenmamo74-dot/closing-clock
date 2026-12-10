import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallApp({ className = "" }: { className?: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [ios, setIos] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    const nav = navigator as Navigator & { standalone?: boolean };
    const update = () => setInstalled(mode.matches || nav.standalone === true);
    update();
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const available = (event: Event) => {
      if (!("prompt" in event) || !("userChoice" in event)) return;
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const complete = () => { setInstalled(true); setPrompt(null); setOpen(false); };
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", complete);
    mode.addEventListener("change", update);
    return () => {
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", complete);
      mode.removeEventListener("change", update);
    };
  }, []);

  async function install() {
    if (!prompt) { setOpen(true); return; }
    setBusy(true);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setOpen(true);
    } finally {
      setPrompt(null);
      setBusy(false);
    }
  }

  if (installed) return null;
  return <>
    <Button type="button" variant="outline" className={className} disabled={busy} onClick={install}>
      <Download /> {busy ? "እባክዎ ይጠብቁ…" : "Eliphaz በስልክ ጫን"}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-lg sm:max-w-md">
        <DialogTitle>Eliphaz በስልክ ጫን</DialogTitle>
        <DialogDescription>ከPlay Store ውጭ በነፃ በስልክዎ መነሻ ገጽ ላይ ያስቀምጡት። ለመጠቀም ኢንተርኔት ያስፈልጋል።</DialogDescription>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed">
          <li>በስልክዎ {ios ? "Safari" : "Chrome"} ውስጥ ይህን አድራሻ ይክፈቱ፦ <a className="break-all text-primary underline" href="https://closing-clock.lovable.app">closing-clock.lovable.app</a></li>
          <li>{ios ? "የማጋራት ምልክቱን (Share) ይጫኑ።" : "ከላይ ያለውን የሶስት ነጥብ ምናሌ (⋮) ይጫኑ።"}</li>
          <li>«Add to Home Screen»{!ios && " ወይም «Install app»"} ይምረጡ፣ ከዚያ «Add» ወይም «Install» ይጫኑ።</li>
        </ol>
        <Button type="button" onClick={() => setOpen(false)}>እሺ</Button>
      </DialogContent>
    </Dialog>
  </>;
}