# GitHub Actions builds and releases

The workflow at `.github/workflows/build-windows-and-chrome.yml` builds the Windows application and Chrome extension, validates the extension, runs .NET tests, and uploads the four distributable packages.

## What happens for each event

| Event | Build and artifact upload | Release publishing |
| --- | --- | --- |
| Push to `main` | Yes | Creates a uniquely named `nightly-*` prerelease |
| Push a `v*` tag | Yes | Creates a normal GitHub Release using that tag |
| Manual run | Yes | Creates a `nightly-*` prerelease for the selected commit |
| Pull request to `main` | Yes | Publishing job runs, but intentionally does not create a release |

The publishing job is no longer conditioned on a version tag at the job level. It runs after every successful build. Pull requests are explicitly prevented from publishing releases.

## Create a stable release

From a local clone, commit and push your changes, then create and push a version tag:

```powershell
git add .
git commit -m "Prepare Charlie MJ Capture Studio release"
git push origin main

git tag v1.0.0
git push origin v1.0.0
```

The tag workflow publishes the Windows installer, portable executable, complete portable package ZIP (including FFmpeg), and Chrome extension ZIP as assets on the `v1.0.0` GitHub Release.

## Required repository setting

Open **Settings → Actions → General → Workflow permissions** and ensure workflows are allowed to use the `GITHUB_TOKEN`. The publishing job declares the least required permission, `contents: write`, in its own job. Organization or enterprise policy may still restrict this permission; if so, an administrator must permit workflow tokens to create releases.

No personal access token or manually created repository secret is required. The workflow uses the automatically provided `GITHUB_TOKEN`.

## Download build-only artifacts

Every successful build uploads `Charlie-MJ-Capture-Studio-Windows-and-Chrome` to the Actions run. These artifacts remain available for the configured 30-day retention period, independently of GitHub Release publishing.
