import { describe, expect, it } from "vitest";
import { ANNUAL_PAYMENT, paymentDeleteSchema, paymentSchema, userEditSchema } from "@/lib/admin-rules";
import { passwordChangeSchema } from "@/lib/account-rules";
const id = "00000000-0000-4000-8000-000000000001";
describe("Admin payment and phone rules", () => {
  it("defaults an annual payment to 2000 birr for 365 days", () => {
    expect(ANNUAL_PAYMENT).toEqual({ days: 365, amount: 2000 });
  });
  it("rejects payments without a positive collected amount", () => {
    expect(paymentSchema.safeParse({ id, userId: id, days: 365, amount: 0, note: "" }).success).toBe(false);
  });
  it("preserves the owner's phone as a valid login number", () => {
    expect(userEditSchema.parse({ id, name: "Temesgen", phone: "+251911992906" }).phone).toBe("0911992906");
  });
  it("allows profile-only edits with an omitted or empty password", () => {
    const profile = { id, name: "Test", phone: "0911992906" };
    expect(userEditSchema.parse(profile).password).toBeUndefined();
    expect(userEditSchema.parse({ ...profile, password: "" }).password).toBe("");
  });
  it("rejects a five-character password and accepts six characters unchanged", () => {
    const profile = { id, name: "Test", phone: "0911992906" };
    expect(userEditSchema.safeParse({ ...profile, password: "abc12" }).success).toBe(false);
    expect(userEditSchema.parse({ ...profile, password: " ab12 " }).password).toBe(" ab12 ");
  });
  it("requires an explicit choice about access when a payment is deleted", () => {
    expect(paymentDeleteSchema.safeParse({ id }).success).toBe(false);
    expect(paymentDeleteSchema.parse({ id, reduceAccess: false }).reduceAccess).toBe(false);
  });
});
describe("Own password change rules", () => {
  it("accepts a new six-character password that is repeated correctly", () => {
    expect(passwordChangeSchema.safeParse({ current: "old123", next: "new123", confirm: "new123" }).success).toBe(true);
  });
  it("rejects a short, mismatched or unchanged new password", () => {
    expect(passwordChangeSchema.safeParse({ current: "old123", next: "new12", confirm: "new12" }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ current: "old123", next: "new123", confirm: "new124" }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ current: "old123", next: "old123", confirm: "old123" }).success).toBe(false);
  });
});
