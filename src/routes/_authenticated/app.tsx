import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { CalendarDays, Check, Home, LogIn, LogOut, MessageCircle, Plus, Settings, IndianRupee } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  collectedThisMonth, formatDate, formatINR, isOverdue, paymentPageUrl, reminderMessage, todayISO, totalPending, whatsappUrl, type Customer,
} from "@/lib/udhaar";
import {
  addGuestCustomer, getGuestCustomers, getGuestProfile, markGuestCustomerPaid, saveGuestProfile, type GuestProfile,
} from "@/lib/guest-storage";

export const Route = createFileRoute("/_authenticated/app")({
  validateSearch: (search: Record<string, unknown>) => ({ guest: search["guest"] === "true" || search["guest"] === true }),
  head: () => ({
    meta: [
      { title: "Payment Dashboard — UdhaarPay" },
      { name: "description", content: "Track pending payments, collections, and customer reminders in your UdhaarPay dashboard." },
      { property: "og:title", content: "Payment Dashboard — UdhaarPay" },
      { property: "og:description", content: "Track pending payments and customer reminders with UdhaarPay." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppPage,
});

type Profile = GuestProfile;

function useProfile(guest: boolean) {
  return useQuery({
    queryKey: ["profile", guest ? "guest" : "account"],
    queryFn: async () => {
      if (guest) return getGuestProfile();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      const id = userData.user?.id;
      if (!id) throw new Error("Please sign in again.");
      const { data, error } = await supabase.from("profiles").select("id,business_name,upi_id,phone").eq("id", id).maybeSingle();
      if (error) throw error;
      return (data ?? { id, business_name: null, upi_id: null, phone: null }) as Profile;
    },
  });
}

function useCustomers(guest: boolean) {
  return useQuery({
    queryKey: ["customers", guest ? "guest" : "account"],
    queryFn: async () => {
      if (guest) return getGuestCustomers();
      const { data, error } = await supabase.from("customers").select("*").order("due_date", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Customer[];
    },
  });
}

function AppPage() {
  const { guest } = Route.useSearch();
  const profile = useProfile(guest);
  const [tab, setTab] = useState<"home" | "add" | "settings">("home");

  if (profile.isLoading) return <div className="grid min-h-screen place-items-center text-muted-foreground">Loading...</div>;
  if (profile.error) return <div className="grid min-h-screen place-items-center p-6 text-center">Data load nahi hua. Refresh karein.</div>;
  const p = profile.data;
  if (!p) return <div className="grid min-h-screen place-items-center p-6 text-center">Data load nahi hua. Refresh karein.</div>;
  if (!p.business_name || !p.upi_id) {
    return (
      <main className="mx-auto max-w-md px-5 py-10">
        <h1 className="text-3xl font-extrabold">Swagat hai! 🙏</h1>
        <p className="mt-2 text-muted-foreground">Shuru karne se pehle apni dukaan ki details bharein.</p>
        <ProfileForm profile={p} guest={guest} submitLabel="Aage badhein / Continue" />
      </main>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-md pb-28">
      <header className="flex items-center justify-between px-5 pt-6">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Namaste 👋</p>
          <h1 className="truncate text-2xl font-extrabold">{p.business_name}</h1>
        </div>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><IndianRupee className="h-5 w-5" /></span>
      </header>
      <div className="px-5 pt-5">
        {tab === "home" && <Dashboard profile={p} guest={guest} onAdd={() => setTab("add")} />}
        {tab === "add" && <AddCustomer guest={guest} onDone={() => setTab("home")} />}
        {tab === "settings" && <SettingsTab profile={p} guest={guest} />}
      </div>
      <nav className="fixed inset-x-0 bottom-0 border-t bg-card/95 backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {([
            ["home", Home, "Home"],
            ["add", Plus, "Add / Jodein"],
            ["settings", Settings, "Settings"],
          ] as const).map(([k, Icon, label]) => (
            <button key={k} onClick={() => setTab(k)} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold", tab === k ? "text-primary" : "text-muted-foreground")}>
              <Icon className="h-6 w-6" />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Dashboard({ profile, guest, onAdd }: { profile: Profile; guest: boolean; onAdd: () => void }) {
  const customers = useCustomers(guest);
  const qc = useQueryClient();
  const [view, setView] = useState<"PENDING" | "PAID">("PENDING");
  const list = customers.data ?? [];

  const markPaid = useMutation({
    mutationFn: async (id: string) => {
      if (guest) {
        markGuestCustomerPaid(id, new Date().toISOString());
        return;
      }
      const { error } = await supabase.from("customers").update({ status: "PAID", paid_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Paid mark ho gaya ✅"); qc.invalidateQueries({ queryKey: ["customers"] }); },
    onError: () => toast.error("Update nahi hua, dobara try karein"),
  });

  const shown = list.filter((c) => c.status === view);
  if (view === "PAID") shown.sort((a, b) => (b.paid_at ?? "").localeCompare(a.paid_at ?? ""));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-pending p-4 text-pending-foreground">
          <p className="text-sm font-semibold opacity-80">Total Pending (₹)</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{formatINR(totalPending(list))}</p>
        </div>
        <div className="rounded-3xl bg-primary p-4 text-primary-foreground">
          <p className="text-sm font-semibold opacity-80">Collected This Month (₹)</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{formatINR(collectedThisMonth(list))}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 rounded-2xl bg-muted p-1">
        {(["PENDING", "PAID"] as const).map((s) => (
          <button key={s} onClick={() => setView(s)} className={cn("h-12 rounded-xl text-base font-bold", view === s ? "bg-card shadow-sm" : "text-muted-foreground")}>
            {s === "PENDING" ? "Pending / Baaki" : "Paid / Mil gaya"} ({list.filter((c) => c.status === s).length})
          </button>
        ))}
      </div>

      {customers.isLoading ? (
        <p className="py-10 text-center text-muted-foreground">Loading...</p>
      ) : shown.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed p-8 text-center">
          <p className="font-semibold">{view === "PENDING" ? "Koi pending payment nahi 🎉" : "Abhi tak koi payment nahi mila"}</p>
          {view === "PENDING" && <Button onClick={onAdd} className="mt-4 h-12 rounded-2xl px-6 font-bold"><Plus className="h-5 w-5" /> Customer jodein</Button>}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((c) => {
            const overdue = isOverdue(c);
            return (
              <li key={c.id} className={cn("rounded-3xl bg-card p-4 shadow-sm", overdue && "ring-2 ring-destructive/40")}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{c.name}</p>
                    <p className="text-sm text-muted-foreground">{c.phone}</p>
                    {c.status === "PAID" && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {c.paid_at
                          ? `Paid ${new Date(c.paid_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
                          : "Paid"}
                        {c.utr_last4 ? ` · UTR: ${c.utr_last4}` : ""}
                      </p>
                    )}
                  </div>
                  <p className="text-xl font-extrabold tabular-nums">{formatINR(Number(c.amount))}</p>
                </div>
                {c.status === "PENDING" && (
                  <p className={cn("mt-2 flex items-center gap-1.5 text-sm font-semibold", overdue ? "text-destructive" : "text-muted-foreground")}>
                    <CalendarDays className="h-4 w-4" />
                    {`Due: ${formatDate(c.due_date)}${overdue ? " · Overdue!" : ""}`}
                  </p>
                )}
                {c.status === "PENDING" && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => {
                        const businessName = profile.business_name;
                        const upiId = profile.upi_id;
                        if (!businessName || !upiId) return;
                        const paymentUrl = paymentPageUrl(
                          window.location.origin,
                          c.id,
                          c.payment_confirmation_token,
                          upiId,
                          businessName,
                          Number(c.amount),
                          c.name,
                          profile.phone,
                        );
                        const message = reminderMessage(c.name, Number(c.amount), businessName, paymentUrl, upiId);
                        window.open(whatsappUrl(c.phone, message), "_blank", "noopener,noreferrer");
                      }}
                      className="h-14 rounded-2xl bg-whatsapp text-base font-bold text-whatsapp-foreground hover:bg-whatsapp/90"
                    >
                      <MessageCircle className="h-5 w-5" /> Send Reminder
                    </Button>
                    <Button variant="outline" disabled={markPaid.isPending} onClick={() => markPaid.mutate(c.id)} className="h-14 rounded-2xl border-2 text-base font-bold">
                      <Check className="h-5 w-5" /> Mark Paid
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const customerSchema = z.object({
  name: z.string().trim().min(1, "Naam daalein").max(100),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{10,16}$/, "Sahi WhatsApp number daalein"),
  amount: z.coerce.number().positive("Amount 0 se zyada ho").max(10000000),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Due date chunein"),
});

function AddCustomer({ guest, onDone }: { guest: boolean; onDone: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: "", phone: "+91 ", amount: "", due_date: todayISO() });
  const add = useMutation({
    mutationFn: async (v: z.infer<typeof customerSchema>) => {
      if (guest) {
        addGuestCustomer({
          ...v,
          id: crypto.randomUUID(),
          status: "PENDING",
          paid_at: null,
          created_at: new Date().toISOString(),
        });
        return;
      }
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      const userId = userData.user?.id;
      if (!userId) throw new Error("Please sign in again.");
      const { error } = await supabase.from("customers").insert({ ...v, user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Customer jud gaya ✅"); qc.invalidateQueries({ queryKey: ["customers"] }); onDone(); },
    onError: () => toast.error("Save nahi hua, dobara try karein"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = customerSchema.safeParse(f);
    if (!r.success) { toast.error(r.error.issues[0]?.message); return; }
    add.mutate(r.data);
  }

  const field = "h-14 rounded-xl text-lg";
  return (
    <form onSubmit={submit} className="space-y-5">
      <h2 className="text-2xl font-extrabold">Naya Customer / Add Customer</h2>
      <div className="space-y-2"><Label htmlFor="name" className="text-base">Customer Name / Naam</Label>
        <Input id="name" className={field} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ramesh Kumar" /></div>
      <div className="space-y-2"><Label htmlFor="phone" className="text-base">WhatsApp Number</Label>
        <Input id="phone" type="tel" inputMode="tel" className={field} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="amount" className="text-base">Amount (₹) / Rakam</Label>
        <Input id="amount" type="number" inputMode="decimal" min="1" step="0.01" className={field} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="500" /></div>
      <div className="space-y-2"><Label htmlFor="due" className="text-base">Due Date / Kab tak</Label>
        <Input id="due" type="date" className={field} value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /></div>
      <Button type="submit" disabled={add.isPending} className="h-14 w-full rounded-2xl text-lg font-bold">{add.isPending ? "Saving..." : "Save Customer"}</Button>
    </form>
  );
}

const profileSchema = z.object({
  business_name: z.string().trim().min(2, "Business name daalein").max(80),
  upi_id: z.string().trim().regex(/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/, "Sahi UPI ID daalein (jaise name@upi)"),
  phone: z.string().trim().max(20),
});

function ProfileForm({ profile, guest, submitLabel }: { profile: Profile; guest: boolean; submitLabel: string }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ business_name: profile.business_name ?? "", upi_id: profile.upi_id ?? "", phone: profile.phone ?? "" });
  const save = useMutation({
    mutationFn: async (v: z.infer<typeof profileSchema>) => {
      if (guest) {
        saveGuestProfile({ ...profile, ...v, phone: v.phone || null });
        return;
      }
      const { error } = await supabase.from("profiles").upsert({ id: profile.id, ...v, phone: v.phone || null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Save ho gaya ✅"); qc.invalidateQueries({ queryKey: ["profile"] }); },
    onError: () => toast.error("Save nahi hua, dobara try karein"),
  });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = profileSchema.safeParse(f);
    if (!r.success) { toast.error(r.error.issues[0]?.message); return; }
    save.mutate(r.data);
  }
  const field = "h-14 rounded-xl text-lg";
  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <div className="space-y-2"><Label htmlFor="bn" className="text-base">Business Name / Dukaan ka naam</Label>
        <Input id="bn" className={field} value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} placeholder="Sharma General Store" /></div>
      <div className="space-y-2"><Label htmlFor="upi" className="text-base">UPI ID</Label>
        <Input id="upi" autoCapitalize="none" className={field} value={f.upi_id} onChange={(e) => setF({ ...f, upi_id: e.target.value })} placeholder="sharma@okaxis" /></div>
      <div className="space-y-2"><Label htmlFor="ph" className="text-base">Phone (optional)</Label>
        <Input id="ph" type="tel" className={field} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+91 98765 43210" /></div>
      <Button type="submit" disabled={save.isPending} className="h-14 w-full rounded-2xl text-lg font-bold">{save.isPending ? "Saving..." : submitLabel}</Button>
    </form>
  );
}

function SettingsTab({ profile, guest }: { profile: Profile; guest: boolean }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div>
      <h2 className="text-2xl font-extrabold">Settings</h2>
      <p className="text-muted-foreground">Apni business details badlein</p>
      <ProfileForm profile={profile} guest={guest} submitLabel="Save karein" />
      {guest ? (
        <Button variant="outline" onClick={() => navigate({ to: "/auth", replace: true })} className="mt-8 h-14 w-full rounded-2xl border-2 text-base font-bold">
          <LogIn className="h-5 w-5" /> Login / Account banayein
        </Button>
      ) : (
        <Button variant="outline" onClick={signOut} className="mt-8 h-14 w-full rounded-2xl border-2 text-base font-bold text-destructive">
          <LogOut className="h-5 w-5" /> Logout
        </Button>
      )}
    </div>
  );
}
