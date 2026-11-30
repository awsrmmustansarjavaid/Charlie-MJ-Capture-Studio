# Windows installer

WiX Toolset packaging is planned here. The installer must:

1. Install the published WPF application and required runtime dependencies.
2. Install the Native Messaging host executable.
3. Register a Native Messaging manifest with the user's exact Chrome extension ID.
4. Create Start Menu shortcuts and optional desktop shortcut.
5. Support clean uninstall and removal of its own registry entries.
6. Never delete the user's screenshots, recordings or projects during uninstall.

Do not ship a production installer until the Native Messaging host routing and extension ID registration are implemented and tested.
