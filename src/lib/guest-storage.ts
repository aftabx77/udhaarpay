import type { Customer } from "@/lib/udhaar";

export type GuestProfile = {
  id: string;
  business_name: string | null;
  upi_id: string | null;
  phone: string | null;
};

const profileKey = "udhaarpay_guest_profile";
const customersKey = "udhaarpay_guest_customers";

export function getGuestProfile(): GuestProfile {
  const emptyProfile: GuestProfile = { id: "guest", business_name: null, upi_id: null, phone: null };
  if (typeof window === "undefined") return emptyProfile;

  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(profileKey) ?? "null");
    if (typeof stored !== "object" || stored === null) return emptyProfile;
    const record = stored as Record<string, unknown>;
    return {
      id: "guest",
      business_name: typeof record["business_name"] === "string" ? record["business_name"] : null,
      upi_id: typeof record["upi_id"] === "string" ? record["upi_id"] : null,
      phone: typeof record["phone"] === "string" ? record["phone"] : null,
    };
  } catch {
    return emptyProfile;
  }
}

export function saveGuestProfile(profile: GuestProfile) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(profileKey, JSON.stringify(profile));
}

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    typeof record["phone"] === "string" &&
    typeof record["amount"] === "number" &&
    Number.isFinite(record["amount"]) &&
    typeof record["due_date"] === "string" &&
    (record["status"] === "PENDING" || record["status"] === "PAID") &&
    (typeof record["paid_at"] === "string" || record["paid_at"] === null) &&
    typeof record["created_at"] === "string"
  );
}

export function getGuestCustomers(): Customer[] {
  if (typeof window === "undefined") return [];

  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(customersKey) ?? "[]");
    return Array.isArray(stored) ? stored.filter(isCustomer) : [];
  } catch {
    return [];
  }
}

export function saveGuestCustomers(customers: Customer[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(customersKey, JSON.stringify(customers));
}

export function addGuestCustomer(customer: Customer) {
  saveGuestCustomers([...getGuestCustomers(), customer]);
}

export function markGuestCustomerPaid(id: string, paidAt: string) {
  saveGuestCustomers(
    getGuestCustomers().map((customer) =>
      customer.id === id ? { ...customer, status: "PAID", paid_at: paidAt } : customer,
    ),
  );
}