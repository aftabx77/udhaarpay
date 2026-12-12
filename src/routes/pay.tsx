import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowUpRight, IndianRupee } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { formatINR, paymentConfirmationMessage, upiLink, whatsappUrl } from "@/lib/udhaar";

export const Route = createFileRoute("/pay")({
  validateSearch: (search: Record<string, unknown>) => {
    const rawAmount = search["am"];
    const amount = typeof rawAmount === "number" ? rawAmount : typeof rawAmount === "string" ? Number(rawAmount) : 0;
    return {
      id: typeof search["id"] === "string" ? search["id"] : "",
      token: typeof search["token"] === "string" ? search["token"] : "",
      pa: typeof search["pa"] === "string" ? search["pa"] : "",
      pn: typeof search["pn"] === "string" ? search["pn"] : "",
      am: Number.isFinite(amount) ? amount : 0,
      cu: typeof search["cu"] === "string" ? search["cu"] : "",
      tel: typeof search["tel"] === "string" ? search["tel"] : "",
    };
  },
  head: () => ({
    meta: [
      { title: "UPI Payment — UdhaarPay" },
      { name: "description", content: "Review the payment details and pay the business using your preferred UPI app." },
      { property: "og:title", content: "UPI Payment — UdhaarPay" },
      { property: "og:description", content: "Review payment details and continue securely in your UPI app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaymentPage,
});

function PaymentPage() {
  const { id, token, pa, pn, am, cu, tel } = Route.useSearch();
  const amount = am;
  const customerName = cu.trim() || "Customer";
  const [utrLast4, setUtrLast4] = useState("");
  const [confirmedUtr, setConfirmedUtr] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecorded, setIsRecorded] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const detailsAreValid =
    /^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/.test(pa.trim()) &&
    pn.trim().length > 0 &&
    Number.isFinite(amount) &&
    amount > 0;
  const canConfirm =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token);
  const upiUrl = upiLink(pa.trim(), pn.trim(), amount, customerName);
  const receiptUrl = tel.trim()
    ? whatsappUrl(tel, paymentConfirmationMessage(customerName, amount, pn, confirmedUtr || undefined))
    : null;

  async function submitConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canConfirm || isSubmitting || (utrLast4 && !/^\d{4}$/.test(utrLast4))) return;
    setIsSubmitting(true);
    setSubmitError("");
    try {
      const { data, error } = await supabase.rpc("confirm_customer_payment", {
        p_customer_id: id,
        p_confirmation_token: token,
        ...(utrLast4 ? { p_utr_last4: utrLast4 } : {}),
      });
      if (error) throw error;
      if (data !== true) {
        setSubmitError("This payment link has expired or the payment was already recorded.");
        return;
      }
      setConfirmedUtr(utrLast4);
      setIsRecorded(true);
    } catch {
      setSubmitError("Payment confirmation could not be saved. Please contact the shopkeeper.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-8">
      <header className="flex items-center gap-2 text-xl font-extrabold">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <IndianRupee className="h-5 w-5" />
        </span>
        UdhaarPay
      </header>

      {isRecorded ? (
        <section className="mt-8 rounded-3xl border border-whatsapp/30 bg-whatsapp/10 p-6 text-center">
          <h1 className="text-2xl font-extrabold text-whatsapp">Payment Recorded! Thank You</h1>
          <p className="mt-3 text-muted-foreground">
            Your payment confirmation was recorded. The shopkeeper should verify it in their UPI app.
          </p>
          {receiptUrl ? (
            <Button asChild className="mt-6 h-14 w-full rounded-2xl bg-whatsapp text-base font-bold text-whatsapp-foreground hover:bg-whatsapp/90">
              <a href={receiptUrl} target="_blank" rel="noopener noreferrer">Send Receipt on WhatsApp</a>
            </Button>
          ) : (
            <>
              <Button disabled className="mt-6 h-14 w-full rounded-2xl bg-whatsapp text-base font-bold text-whatsapp-foreground">
                Send Receipt on WhatsApp
              </Button>
              <p className="mt-3 text-sm text-muted-foreground">The shopkeeper hasn’t added a WhatsApp number to this payment link.</p>
            </>
          )}
        </section>
      ) : detailsAreValid ? (
        <div className="flex flex-1 flex-col pt-8">
          <p className="text-sm font-semibold text-muted-foreground">Pay to</p>
          <h1 className="mt-1 break-words text-3xl font-extrabold">{pn}</h1>
          <p className="mt-2 text-base text-muted-foreground">For {customerName}</p>

          <section className="mt-7 rounded-3xl bg-card p-5 text-center shadow-sm">
            <p className="text-sm font-semibold text-muted-foreground">Amount due</p>
            <p className="mt-1 break-all text-4xl font-extrabold tabular-nums">{formatINR(amount)}</p>
          </section>

          <section className="mt-6 flex justify-center rounded-3xl bg-card p-5 shadow-sm" aria-label="UPI payment QR code">
            <QRCodeSVG value={upiUrl} size={232} level="M" marginSize={4} title={`UPI payment to ${pn}`} />
          </section>

          <Button asChild className="mt-6 h-14 w-full rounded-2xl bg-whatsapp text-lg font-bold text-whatsapp-foreground hover:bg-whatsapp/90">
            <a href={upiUrl}>
              <ArrowUpRight className="h-5 w-5" /> Pay via UPI App
            </a>
          </Button>
          <form onSubmit={submitConfirmation} className="mt-6 space-y-4 rounded-3xl bg-card p-5 shadow-sm">
            <div className="space-y-2">
              <Label htmlFor="utr-last4" className="text-base font-semibold">Last 4 digits of UPI Ref / UTR (Optional)</Label>
              <Input
                id="utr-last4"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={utrLast4}
                onChange={(event) => setUtrLast4(event.target.value.replace(/\D/g, "").slice(0, 4))}
                className="h-12 rounded-xl text-lg"
                placeholder="1234"
              />
            </div>
            <Button type="submit" disabled={!canConfirm || isSubmitting || Boolean(utrLast4 && !/^\d{4}$/.test(utrLast4))} className="h-14 w-full rounded-2xl bg-whatsapp text-base font-bold text-whatsapp-foreground hover:bg-whatsapp/90">
              {isSubmitting ? "Recording..." : "Maine Payment Kar Diya (I Have Paid)"}
            </Button>
            {submitError && <p role="alert" className="text-sm font-semibold text-destructive">{submitError}</p>}
            {!canConfirm && (
              <p className="text-sm text-muted-foreground">
                This payment link can’t update a shared record in Guest Mode. Please contact the shopkeeper to confirm payment.
              </p>
            )}
          </form>
          <p className="mt-4 break-all text-center text-sm text-muted-foreground">UPI ID: {pa}</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <h1 className="text-2xl font-extrabold">Payment details unavailable</h1>
          <p className="mt-2 text-muted-foreground">Please ask the sender to share the payment link again.</p>
          <Button asChild variant="outline" className="mt-6 h-12 rounded-2xl px-6 font-bold">
            <Link to="/">Back to UdhaarPay</Link>
          </Button>
        </div>
      )}
    </main>
  );
}