# Security

Implemented controls:

- Central API client with timeout and structured errors.
- Server CORS allowlist via `CLIENT_ORIGIN`.
- Security headers on API responses.
- Request body limit for JSON endpoints.
- Basic per-IP rate limiting.
- Allowlisted external booking URLs.
- Idempotency-Key requirement for revalidation.
- No card form, CVV, UPI PIN, OTP, or provider password collection.

Production additions before live bookings:

- Formal provider contracts and credential storage.
- Strong schema validation library.
- Structured audit logging with sensitive field redaction.
- Hosted payment gateway integration and webhook verification.
- HTTP-only SAFARA account cookies if account login is added.
