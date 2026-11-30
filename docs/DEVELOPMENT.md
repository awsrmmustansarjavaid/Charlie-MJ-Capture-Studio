# Development guide

## Coding conventions

- Use descriptive PascalCase identifiers in C#.
- Use camelCase for local variables and JavaScript functions.
- Keep methods focused and asynchronous for I/O.
- Pass `CancellationToken` through long-running operations.
- Validate public method arguments.
- Log failures with exception context; never log screenshot or audio contents.
- Add XML documentation to public APIs.
- Keep WPF code-behind limited to view events and presentation concerns.

## Pull request checklist

- [ ] Code builds in Release configuration.
- [ ] Tests pass.
- [ ] No secrets or personal data are committed.
- [ ] New public APIs are documented.
- [ ] User-facing permissions are justified.
- [ ] Offline behavior is preserved.
- [ ] No OCR dependency or feature is introduced.
