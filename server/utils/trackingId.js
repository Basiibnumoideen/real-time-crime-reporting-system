import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const generateTrackingId = () => {
    const bytes = crypto.randomBytes(6);
    let code = "";
    for (let i = 0; i < 6; i += 1) {
        code += ALPHABET[bytes[i] % ALPHABET.length];
    }
    return `SW-${code}`;
};

export const normalizeTrackingId = (raw) =>
    String(raw ?? "")
        .trim()
        .toUpperCase();

export const hashTrackingId = (raw) => {
    const normalized = normalizeTrackingId(raw);
    return crypto.createHash("sha256").update(normalized).digest("hex");
};
