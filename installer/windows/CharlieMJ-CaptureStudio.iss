; Charlie MJ Capture Studio - Windows installer
#define AppName "Charlie MJ Capture Studio"
#define AppVersion "1.0.0"
#define AppPublisher "Charlie MJ"
#define AppExeName "CharlieMJ.CaptureStudio.App.exe"

[Setup]
AppId={{B9B1E0C4-AD73-4A8C-A8C8-CC2C9F3E17B1}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher={#AppPublisher}
DefaultDirName={autopf}\Charlie MJ Capture Studio
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
OutputDir=..\..\dist
OutputBaseFilename=CharlieMJ-CaptureStudio-Setup
SetupIconFile=..\..\assets\program\charlie-mj-capture-studio.ico
UninstallDisplayIcon={app}\{#AppExeName}
ArchitecturesInstallIn64BitMode=x64
ArchitecturesAllowed=x64
PrivilegesRequired=admin
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no

[Files]
Source: "..\..\publish\win-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExeName}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExeName}"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Run]
Filename: "{app}\{#AppExeName}"; Description: "Launch {#AppName}"; Flags: postinstall nowait skipifsilent

[UninstallDelete]
; Intentionally do not delete user capture folders or personal files.
