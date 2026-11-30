# Windows installer

The GitHub Actions workflow compiles `CharlieMJ-CaptureStudio-Setup.exe` using Inno Setup.

The installer installs the self-contained `win-x64` WPF application, creates Start Menu shortcuts, optionally creates a desktop shortcut, and registers an uninstaller. It does not remove user capture data on uninstall.

The portable executable is also published separately. The portable executable is self-contained for Windows x64 and does not require a separately installed .NET Desktop Runtime.

The Chrome extension is packaged as a separate ZIP because Chrome extensions are installed through Chrome's extension manager, not by copying files into the Windows application installer.
