export type Customer = {
  id: string;
  name: string;
  phone: string;
  amount: number;
  due_date: string;
  status: "PENDING" | "PAID";
  paid_at: string | null;
  created_at: string;
  payment_confirmation_token?: string | null;
  utr_last4?: string | null;
};

export function todayISO(now = new Date()) {
  const d = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

export function isOverdue(c: Pick<Customer, "status" | "due_date">, now = new Date()) {
  return c.status === "PENDING" && c.due_date < todayISO(now);
}

export function totalPending(list: Customer[]) {
  return list.filter((c) => c.status === "PENDING").reduce((s, c) => s + Number(c.amount), 0);
}

export function collectedThisMonth(list: Customer[], now = new Date()) {
  return list
    .filter((c) => {
      if (c.status !== "PAID" || !c.paid_at) return false;
      const p = new Date(c.paid_at);
      return p.getFullYear() === now.getFullYear() && p.getMonth() === now.getMonth();
    })
    .reduce((s, c) => s + Number(c.amount), 0);
}

export function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function formatDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function upiLink(upiId: string, businessName: string, amount: number, customerName?: string) {
  const p = new URLSearchParams({ pa: upiId, pn: businessName, am: String(amount), cu: "INR" });
  if (customerName) p.set("tn", customerName);
  return "upi://pay?" + p.toString().replace(/\+/g, "%20");
}

export function paymentPageUrl(
  origin: string,
  customerId: string,
  confirmationToken: string | null | undefined,
  upiId: string,
  businessName: string,
  amount: number,
  customerName: string,
  shopkeeperPhone?: string | null,
) {
  const url = new URL("/pay", origin);
  url.searchParams.set("id", customerId);
  if (confirmationToken) url.searchParams.set("token", confirmationToken);
  url.searchParams.set("pa", upiId);
  url.searchParams.set("pn", businessName);
  url.searchParams.set("am", String(amount));
  url.searchParams.set("cu", customerName);
  if (shopkeeperPhone) url.searchParams.set("tel", shopkeeperPhone);
  return url.toString();
}

export function reminderMessage(name: string, amount: number, businessName: string, paymentUrl: string, upiId?: string) {
  return (
    `Namaste ${name} ji 🙏\n\n` +
    `Aapka ${formatINR(amount)} ka payment ${businessName} mein pending hai. ` +
    `Kripya jab samay mile, payment kar dijiye.\n\n` +
    `Payment link par tap karein:\n${paymentUrl}\n\n` +
    (upiId ? `UPI ID: ${upiId}\n\n` : "") +
    `Dhanyavaad! 😊\n— ${businessName}`
  );
}

export function paymentConfirmationMessage(customerName: string, amount: number, businessName: string, utrLast4?: string) {
  return (
    `Namaste ${businessName} ji 🙏\n\n` +
    `${customerName} ne ${formatINR(amount)} payment kar diya hai.\n` +
    (utrLast4 ? `UPI Ref / UTR ke aakhri 4 ank: ${utrLast4}\n` : "") +
    `Kripya apne UPI app mein payment verify karein.\n\n— ${customerName}`
  );
}

export function whatsappUrl(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
