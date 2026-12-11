# Contributing

1. Keep the product Chrome-extension-only. Do not add a desktop executable, native host, installer or Native Messaging dependency.
2. Preserve Manifest V3 and request the smallest practical permissions.
3. Prefer `activeTab` and optional origin permissions over broad automatic site access.
4. Keep long-running capture orchestration out of the toolbar popup.
5. Handle cancellation, permission denial, unsupported pages and memory limits explicitly.
6. Run `node scripts/validate-extension.mjs` before submitting changes.
7. Test real Chrome interactions and update `docs/TESTING.md` when behavior changes.

Use small, focused pull requests and document any new permission in the README and privacy notice.
