# Chrome Native Messaging setup

Chrome Native Messaging uses length-prefixed JSON over standard input/output.

## Host manifest example

Replace `YOUR_EXTENSION_ID` and the executable path with values from your actual installation:

```json
{
  "name": "com.charliemj.capturestudio",
  "description": "Charlie MJ Capture Studio native messaging host",
  "path": "C:\\Program Files\\Charlie MJ Capture Studio\\CharlieMJ.CaptureStudio.NativeHost.exe",
  "type": "stdio",
  "allowed_origins": [
    "chrome-extension://YOUR_EXTENSION_ID/"
  ]
}
```

The installer must register the manifest path under the appropriate Chrome Native Messaging Hosts registry key. Do not use a wildcard extension origin.

The current host validates message framing and size, then returns an explicit not-implemented response. It does not yet launch or control the WPF application.
