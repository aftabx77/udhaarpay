import { describe, it, expect } from "vitest";
import { isOverdue, totalPending, collectedThisMonth, paymentConfirmationMessage, paymentPageUrl, reminderMessage, upiLink, whatsappUrl, type Customer } from "@/lib/udhaar";

const base: Customer = { id: "1", name: "A", phone: "+91 98", amount: 100, due_date: "2026-01-10", status: "PENDING", paid_at: null, created_at: "" };

describe("udhaar rules", () => {
  it("overdue only when pending and past due", () => {
    const now = new Date("2026-01-11T10:00:00");
    expect(isOverdue(base, now)).toBe(true);
    expect(isOverdue({ ...base, status: "PAID" }, now)).toBe(false);
    expect(isOverdue({ ...base, due_date: "2026-01-11" }, now)).toBe(false);
  });
  it("totals pending and this month's collected", () => {
    const now = new Date("2026-01-20T10:00:00");
    const list: Customer[] = [
      base,
      { ...base, amount: 50 },
      { ...base, amount: 200, status: "PAID", paid_at: "2026-01-05T10:00:00Z" },
      { ...base, amount: 999, status: "PAID", paid_at: "2025-12-05T10:00:00Z" },
    ];
    expect(totalPending(list)).toBe(150);
    expect(collectedThisMonth(list, now)).toBe(200);
  });
  it("builds UPI and WhatsApp links", () => {
    expect(upiLink("shop@upi", "Ram Store", 250)).toBe("upi://pay?pa=shop%40upi&pn=Ram%20Store&am=250&cu=INR");
    expect(whatsappUrl("+91 98765-43210", "hi")).toBe("https://wa.me/919876543210?text=hi");
  });
  it("creates a clickable payment page URL with customer details and no raw UPI scheme in reminders", () => {
    const url = paymentPageUrl("https://udhaarpay.example", "record-123", "secret-token", "shop@upi", "Ram Store", 250, "Ramesh Kumar", "+91 98765 43210");
    expect(url).toBe("https://udhaarpay.example/pay?id=record-123&token=secret-token&pa=shop%40upi&pn=Ram+Store&am=250&cu=Ramesh+Kumar&tel=%2B91+98765+43210");
    expect(upiLink("shop@upi", "Ram Store", 250, "Ramesh Kumar")).toBe("upi://pay?pa=shop%40upi&pn=Ram%20Store&am=250&cu=INR&tn=Ramesh%20Kumar");
    const message = reminderMessage("Ramesh", 250, "Ram Store", url, "shop@upi");
    expect(message).toContain(url);
    expect(message).not.toContain("upi://");
    expect(paymentConfirmationMessage("Ramesh Kumar", 250, "Ram Store", "1234")).toContain("UTR ke aakhri 4 ank: 1234");
  });
});
