# Phase 8 Quick SOS Implementation Plan

1. Add `client/src/components/vault/QuickSosPanel.jsx` with bilingual safety illustrations, click-only GPS capture, duration/note/case options, manual city fallback, quick-dial cards, active countdown/share, nearest OSC, and beacon wipe.
2. Replace the `/sos/:token` viewer with a standalone mobile response screen that handles expiration, countdown, coordinates/maps, nearest OSC, and 991/907 calls.
3. Mount the panel in the vault SOS tab and use the existing `/api/sos/quick-dial` and `/api/sos/beacon` API helpers; update shared theme variables to rose/plum light and dark palettes.
4. Verify with `npm run build` in `client` and report any remaining runtime/backend limitations.
