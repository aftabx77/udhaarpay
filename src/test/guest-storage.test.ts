// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { addGuestCustomer, getGuestCustomers, getGuestProfile, markGuestCustomerPaid, saveGuestProfile } from "@/lib/guest-storage";

describe("guest mode storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("keeps business details in this browser", () => {
    const profile = { id: "guest", business_name: "Ram Store", upi_id: "ram@upi", phone: "+91 98765 43210" };
    saveGuestProfile(profile);

    expect(getGuestProfile()).toEqual(profile);
  });

  it("keeps customer reminders and paid status in this browser", () => {
    addGuestCustomer({
      id: "customer-1",
      name: "Ramesh",
      phone: "+91 98765 43210",
      amount: 250,
      due_date: "2026-12-01",
      status: "PENDING",
      paid_at: null,
      created_at: "2026-12-01T10:00:00.000Z",
    });
    markGuestCustomerPaid("customer-1", "2026-12-02T10:00:00.000Z");

    expect(getGuestCustomers()).toEqual([
      expect.objectContaining({ id: "customer-1", name: "Ramesh", status: "PAID", paid_at: "2026-12-02T10:00:00.000Z" }),
    ]);
  });
});