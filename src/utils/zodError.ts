import { ZodError } from "zod";

export function formatZodFirstMessages(err: ZodError): string {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const issue of err.issues) {
    const field = String(issue.path[0] ?? "unknown");
    if (seen.has(field)) continue; // chỉ lấy lỗi đầu tiên của field
    out.push(issue.message + " (" + field + ")"); // message đã tối giản từ schema
    seen.add(field);
  }
  return out.join(", ");
}
