// Shared by the review step and the POST handler. Lengths are UTF-16 code units.
export const limits = {
  companyName: 200,
  contactName: 120,
  email: 254,
  phone: 80,
  country: 120,
  preferredLanguage: 8,
  productName: 240,
  modelNumber: 160,
  quantity: 80,
  message: 5000,
} as const;

export type InquiryData = Record<keyof typeof limits, string>;

export function validEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= limits.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
