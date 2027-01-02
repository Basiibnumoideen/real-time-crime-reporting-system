import { rateLimit } from "express-rate-limit";

const skipInTestUnlessForced = (req) =>
    process.env.NODE_ENV === "test" && req.headers["x-enable-rate-limit"] !== "true";

export const reportSubmitLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipInTestUnlessForced,
    message: { message: "Too many reports submitted from this IP. Please try again later." },
});

export const trackLookupLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipInTestUnlessForced,
    message: { message: "Too many tracking lookup attempts. Please wait a few minutes." },
});

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipInTestUnlessForced,
    message: { message: "Too many authentication requests. Please try again shortly." },
});
