# Software Requirements Specification (SRS) — Gasha (Smart Calc)
**Bruh-Enat Women's Tech Innovation Hackathon 2026 — Track 01: Reporting GBV & Accessing Support**

> Note: Full functional and security requirements are also defined in the project SRS PDF. This document records the on-disk specification additions for **WCAG 2.1 Level AA Accessibility & Discreet Audio Safety**.

---

## NFR — Accessibility & Discreet Audio Safety (WCAG 2.1 Level AA)

1. **WCAG 2.1 Level AA Compliance (TalkBack, VoiceOver, NVDA):**
   - All survivor and responder views must expose semantic HTML5 landmarks (`<header>`, `<nav>`, `<main role="main">`, `<footer>`) and proper heading hierarchy (`h1`–`h3`).
   - Dynamic status updates, triage alerts, and form validation errors must use `aria-live="polite"` for non-urgent updates and `aria-live="assertive"` for time-critical 72-hour HIV PEP alerts.
   - 100% keyboard navigability (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`) with visible focus indicators (`>= 3:1` contrast) and zero keyboard traps.
   - Responsive typography supporting **200% text scaling** without horizontal overflow or clipped controls.

2. **Discreet Screen-Reader Privacy:**
   - **Quick-Exit Neutral Announcement:** Triggering Quick-Exit (`Escape`, triple-tap, or panic wipe) must immediately clear sensitive DOM state and announce a neutral `"Calculator reset"` message via `aria-live="assertive"`, never speaking GBV-related terms aloud.
   - **Masked PIN & Case Code Playback:** 4-digit tracking PINs, duress PINs, and `GSH-XXXX-XXXX` case codes must use masked `aria-label` attributes (e.g., `"PIN digit entered"` / `"Protected case code"` with explicit opt-in reveal) so screen readers do not speak sensitive credentials aloud in public or near an abuser.
   - **Digit-Separated Hotline Readouts:** Emergency numbers (`9 9 1`, `9 0 7`, `7 7 1 1`, `9 5 2`) must provide spaced `screen_reader_announcement_en` and `screen_reader_announcement_am` strings so assistive technologies pronounce each digit clearly.
