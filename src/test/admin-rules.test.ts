import { describe, expect, it } from "vitest";
import { ANNUAL_PAYMENT, paymentSchema, userEditSchema } from "@/lib/admin-rules";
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
});