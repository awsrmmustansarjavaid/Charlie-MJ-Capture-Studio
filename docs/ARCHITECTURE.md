# Architecture

## Projects

- **Core**: domain models and abstractions; no UI or platform implementation.
- **Application**: use cases and workflows; depends on Core.
- **Infrastructure**: Windows APIs, media processing, persistence and file system.
- **App**: WPF presentation and dependency-injection composition root.
- **NativeHost**: Chrome Native Messaging process.

## Dependency direction

`App -> Application -> Core`

`App -> Infrastructure -> Core`

`NativeHost` will communicate with the desktop process through a validated local IPC channel in a later milestone.

## Capture flow

1. WPF invokes an Application workflow.
2. Workflow resolves a destination folder.
3. Core interface dispatches to the Infrastructure implementation.
4. Infrastructure captures and saves the image.
5. A result model is returned to the UI.

## Platform notes

The initial screenshot service uses GDI screen copying as a simple Windows baseline. Advanced capture will move to Windows Graphics Capture for better window capture behavior and modern Windows support. Protected surfaces and DRM content remain subject to OS restrictions.
