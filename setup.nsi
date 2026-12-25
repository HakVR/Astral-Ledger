Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!define APP "Astral Ledger Preview"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\app.astralledger.preview"
!define WV "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
Name "${APP} ${VER}"
OutFile "Astral Ledger Setup ${VER}.exe"
InstallDir "$LOCALAPPDATA\Programs\${APP}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "FileDescription" "Astral Ledger Setup"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "Astral Ledger"
!define MUI_ICON "src-tauri\icon.ico"
!define MUI_UNICON "src-tauri\icon.ico"
!define MUI_WELCOMEPAGE_TEXT "Install Astral Ledger Preview for this Windows account. Close any open previews before continuing. Your original Astral Ledger installation and character files will stay in place."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP}.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Var CheckOnly
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK "This edition requires 64-bit Windows." /SD IDOK
    Abort
  ${EndIf}
  ReadRegStr $0 HKLM "${WV}" "pv"
  ${If} $0 == ""
  ${OrIf} $0 == "0.0.0.0"
    ReadRegStr $0 HKCU "${WV}" "pv"
  ${EndIf}
  ${If} $0 == ""
  ${OrIf} $0 == "0.0.0.0"
    MessageBox MB_YESNO "Install Microsoft Edge WebView2 Runtime first, then run Setup again. Open Microsoft's download page?" /SD IDNO IDNO done
    ExecShell "open" "https://developer.microsoft.com/microsoft-edge/webview2/"
    done:
    Abort
  ${EndIf}
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/CHECKONLY" $1
  ${IfNot} ${Errors}
    StrCpy $CheckOnly "yes"
    InitPluginsDir
    StrCpy $INSTDIR "$PLUGINSDIR\check"
  ${Else}
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${APP}"
  ${EndIf}
FunctionEnd

Section
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File "Windows-${VER}\${APP}.exe"
  File "Windows-${VER}\WebView2Loader.dll"
  File "Windows-${VER}\README.md"
  File "Windows-${VER}\TESTS.md"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  ${If} $CheckOnly == "yes"
    CreateShortcut "$INSTDIR\${APP}.lnk" "$INSTDIR\${APP}.exe"
    IfErrors failed
    IfFileExists "$INSTDIR\Uninstall.exe" 0 failed
    IfFileExists "$INSTDIR\WebView2Loader.dll" 0 failed
    IfFileExists "$INSTDIR\${APP}.exe" 0 failed
    SetErrorLevel 42
    Quit
    failed:
    SetErrorLevel 1
    Quit
  ${EndIf}
  CreateShortcut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${APP}.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\${APP}.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\README.md"
  Delete "$INSTDIR\TESTS.md"
  Delete "$INSTDIR\Uninstall.exe"
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  DeleteRegKey HKCU "${KEY}"
  RMDir "$INSTDIR"
SectionEnd
