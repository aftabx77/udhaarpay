import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, IndianRupee, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UdhaarPay — Udhaar wapas, bina jhanjhat" },
      { name: "description", content: "Pending payments track karein aur WhatsApp par UPI link ke saath reminder bhejein." },
      { property: "og:title", content: "UdhaarPay — Udhaar wapas, bina jhanjhat" },
      { property: "og:description", content: "Pending payments track karein aur WhatsApp par UPI link ke saath reminder bhejein." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
      <div className="flex items-center gap-2 text-xl font-extrabold">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary text-primary-foreground"><IndianRupee className="h-5 w-5" /></span>
        UdhaarPay
      </div>
      <h1 className="mt-14 text-4xl font-extrabold leading-tight tracking-tight">
        Udhaar wapas lao,<br /><span className="text-primary">bina jhanjhat.</span>
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">Customers ka pending hisaab rakhein aur ek tap mein WhatsApp reminder bhejein — UPI payment link ke saath.</p>
      <ul className="mt-8 space-y-4">
        {[
          [IndianRupee, "Total pending ek nazar mein"],
          [MessageCircle, "Polite Hinglish WhatsApp reminder"],
          [BellRing, "Overdue payments red mein"],
        ].map(([Icon, t], i) => {
          const I = Icon as typeof IndianRupee;
          return (
            <li key={i} className="flex items-center gap-3 rounded-2xl bg-card p-4 font-semibold shadow-sm">
              <I className="h-5 w-5 text-primary" /> {t as string}
            </li>
          );
        })}
      </ul>
      <div className="mt-auto pt-10">
        <Button asChild size="lg" className="h-14 w-full rounded-2xl text-lg font-bold">
          <Link to="/app" search={{ guest: false }}>Shuru karein / Get Started</Link>
        </Button>
      </div>
    </main>
  );
}
