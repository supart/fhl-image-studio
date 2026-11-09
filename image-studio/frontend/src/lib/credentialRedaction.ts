const TOKEN_PATTERN = /\b(?:sk|msk)-[A-Za-z0-9._-]{4,}\b/gi;
const BEARER_PATTERN = /\bBearer\s+[^\s,;"']+/gi;

export function redactCredentialText(value: unknown, secrets: readonly string[] = []): string {
  let text = String(value ?? "");
  const candidates = [...new Set(secrets.map((secret) => String(secret || "").trim()).filter(Boolean))]
    .sort((left, right) => right.length - left.length);
  for (const secret of candidates) text = text.split(secret).join("[redacted]");
  return text
    .replace(BEARER_PATTERN, "[redacted]")
    .replace(TOKEN_PATTERN, "[redacted]");
}
