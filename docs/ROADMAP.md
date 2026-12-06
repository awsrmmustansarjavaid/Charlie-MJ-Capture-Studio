# Product roadmap and implementation status

This roadmap distinguishes implemented code from planned functionality.

| Module | Current status |
|---|---|
| WPF application shell | Implemented |
| Dependency injection | Implemented |
| Full virtual desktop screenshot | Initial implementation |
| Chrome visible-tab screenshot | Implemented |
| Native Messaging protocol reader | Initial foundation; no desktop command routing |
| Full-page webpage stitching (Chrome) | Implemented and tested |
| Region screenshot with scrolling (Chrome) | Implemented and tested; Windows app region UI separate |
| Desktop recording | Planned |
| Chrome recording | Planned |
| Audio and webcam | Planned |
| Image editor | Planned |
| Video editor | Planned |
| PDF tools | Planned |
| Capture library and SQLite | Planned |
| WiX installer | Planned |

## Delivery sequence

1. Stabilize and test the Windows screenshot foundation.
2. Implement monitor/window/region selection and capture history.
3. Implement full-page Chrome capture and scrolling-container capture.
4. Complete Native Messaging request routing and installer registration.
5. Implement desktop and browser recording.
6. Implement image and PDF tools.
7. Implement video editing and media export.
8. Add local database, library and recovery workflows.
9. Package, sign and validate the installer.
