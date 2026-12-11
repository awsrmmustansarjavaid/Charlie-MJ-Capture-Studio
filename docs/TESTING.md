# Chrome test checklist

Run these checks in a real Chrome 116+ profile after loading the unpacked extension.

- [ ] Extension loads without manifest or service-worker errors.
- [ ] Visible screenshot saves a readable image.
- [ ] Area selector works in all drag directions; Escape cancels.
- [ ] Selected-element capture crops the clicked element.
- [ ] Full-page capture stitches a long article and restores the original scroll position.
- [ ] Full-page capture on a lazy-loaded page is reviewed for missing sections.
- [ ] Manual section capture stitches in capture order.
- [ ] URL batch rejects malformed/non-HTTP(S) URLs and captures valid pages.
- [ ] Tab recording creates a playable WebM; check tab audio where available.
- [ ] Screen/window recording prompts for a source and creates a playable WebM.
- [ ] Image editor loads local images and exports PNG/JPEG.
- [ ] Rotate, crop, pen, rectangle, arrow, text and pixelation tools work.
- [ ] PDF export opens the print dialog and Save as PDF produces a valid document.
- [ ] Settings survive a Chrome restart.
- [ ] Diagnostics report the available Chrome APIs.
- [ ] Protected/internal pages fail with a clear message rather than crashing.

Test at browser zoom 80%, 100%, 125% and 150%, with both short and very long pages. Test pages with sticky headers, lazy images, nested scroll containers, and dynamic content. Document any site-specific limitation.

Static checks only validate files and syntax. They cannot prove Chrome permission prompts, recording device behavior, downloads, or page-specific stitching work on every machine.
