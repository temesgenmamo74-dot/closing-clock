import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 6;
export const passwordChangeSchema = z.object({
  current: z.string().min(1, "የአሁኑን የይለፍ ቃል ያስገቡ።"),
  next: z.string().min(MIN_PASSWORD_LENGTH, "አዲሱ የይለፍ ቃል ቢያንስ 6 ፊደል ይሁን።"),
  confirm: z.string(),
}).superRefine((v, ctx) => {
  if (v.next !== v.confirm) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["confirm"], message: "አዲሱ የይለፍ ቃል ሁለቱም ቦታ አንድ ዓይነት ይሁን።" });
  else if (v.next === v.current) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["next"], message: "አዲሱ የይለፍ ቃል ከአሁኑ የተለየ ይሁን።" });
});
