import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { IndianRupee, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In or Create Account — UdhaarPay" },
      { name: "description", content: "Sign in or create an UdhaarPay account to manage your customer payments." },
      { property: "og:title", content: "Sign In or Create Account — UdhaarPay" },
      { property: "og:description", content: "Manage customer payments with your UdhaarPay account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("Sahi email daalein").max(255),
  password: z.string().min(6, "Password kam se kam 6 characters").max(72),
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message); return; }
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (error) { toast.error("Login nahi hua: " + error.message); return; }
      navigate({ to: "/app", search: { guest: false }, replace: true });
      return;
    } else {
      const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: window.location.origin + "/app" } });
      if (error) { setBusy(false); toast.error(error.message); return; }
      if (!data.session) {
        const { error: loginError } = await supabase.auth.signInWithPassword(parsed.data);
        if (loginError) {
          setBusy(false);
          toast.error("Account ban gaya, lekin login nahi hua. Dobara login karein.");
          return;
        }
      }
      setBusy(false);
      navigate({ to: "/app", search: { guest: false }, replace: true });
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8 flex items-center gap-2 text-xl font-extrabold">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary text-primary-foreground"><IndianRupee className="h-5 w-5" /></span>
        UdhaarPay
      </div>
      <form onSubmit={submit} className="space-y-5 rounded-3xl bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Login karein" : "Naya account banayein"}</h1>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-base">Email</Label>
          <Input id="email" type="email" inputMode="email" autoComplete="email" className="h-14 rounded-xl text-lg" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password" className="text-base">Password</Label>
          <Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="h-14 rounded-xl text-lg" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy} className="h-14 w-full rounded-2xl text-lg font-bold">
          {busy ? "Ruko..." : mode === "login" ? "Login" : "Sign up"}
        </Button>
        <button type="button" className="w-full text-center font-semibold text-primary" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Naya account? Sign up karein" : "Pehle se account hai? Login karein"}
        </button>
      </form>
      <Button
        variant="outline"
        type="button"
        onClick={() => navigate({ to: "/app", search: { guest: true }, replace: true })}
        className="mt-4 h-14 w-full rounded-2xl border-2 text-sm font-bold"
      >
        <UserRound className="h-5 w-5" /> Continue without Login (Guest Mode)
      </Button>
    </main>
  );
}
