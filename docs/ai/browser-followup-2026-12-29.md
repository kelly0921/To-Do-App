# Browser continuation follow-up

## Plan before changes

Preserve the static HTML/CSS/CDN structure and the existing localStorage `data` array. Validate add, reload, edit, cancel, delete and literal text in isolated browser contexts. Source inspection found that opening Edit immediately removes the saved task, so cancelling loses it; the form's recursive Add click is also unnecessary. Fix only the task transaction and rendering boundary, retaining saved records until a successful submit. Render user text as text rather than HTML. Keep the old schema and never clear existing browser storage.

Add a read-only hosted Chromium check, serving on loopback and installing tools in temporary runner storage. Use the same Bootstrap 5.1.3 bytes for tests, verify them against the existing script/style integrity hashes, and intercept CDN requests with those bytes. Do not replace production CDN URLs, add a framework or publish the site. Require hosted acceptance and independent review before merge.

## Research

- https://playwright.dev/docs/browser-contexts: isolated, nonpersistent browser contexts keep sample task data separate from user profiles.
- https://getbootstrap.com/docs/5.1/components/modal/: use `getOrCreateInstance(...).hide()` and `hidden.bs.modal` for submission/cancel cleanup.
- https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent: setting task fields as text avoids interpreting HTML markup.

This closes a local workflow gap, not cloud synchronization: real tasks remain in their original browser and origin. Export existing data before moving it.
