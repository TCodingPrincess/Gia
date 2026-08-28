function readServiceAccount(): { client_email: string; private_key: string } | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    // Accept either the raw JSON or a base64-encoded copy of it (base64 is easier
    // to paste into a single-line Vercel env var without escaping issues).
    const jsonText = raw.trim().startsWith("{")
      ? raw
      : Buffer.from(raw, "base64").toString("utf-8");
    const parsed = JSON.parse(jsonText);
    if (!parsed.client_email || !parsed.private_key) return null;
    return { client_email: parsed.client_email, private_key: parsed.private_key };
  } catch {
    return null;
  }
}

export const config = {
  get sessionSecret(): string {
    const secret = process.env.SESSION_SECRET;
    if (secret && secret.length >= 16) return secret;
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "SESSION_SECRET chưa được cấu hình (cần chuỗi bí mật >= 16 ký tự) trên môi trường production.",
      );
    }
    return "dev-only-insecure-secret-do-not-use-in-prod";
  },
  get adminPassword(): string | null {
    return process.env.ADMIN_PASSWORD || null;
  },
  get viewerPassword(): string | null {
    return process.env.VIEWER_PASSWORD || null;
  },
  get driveFileId(): string | null {
    return process.env.GOOGLE_DRIVE_FILE_ID || null;
  },
  get serviceAccount() {
    return readServiceAccount();
  },
  get isDriveConfigured(): boolean {
    return Boolean(this.driveFileId && this.serviceAccount);
  },
  get anthropicApiKey(): string | null {
    return process.env.ANTHROPIC_API_KEY || null;
  },
  get openaiApiKey(): string | null {
    return process.env.OPENAI_API_KEY || null;
  },
  get isWritableFilesystem(): boolean {
    // Vercel (and most serverless hosts) ship a read-only deployment bundle.
    // VERCEL is set on every Vercel runtime (build, dev, and prod).
    return !process.env.VERCEL;
  },
};
