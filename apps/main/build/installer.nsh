; electron-builder NSIS hooks for AMY STATIONS.
;
; Two jobs live here:
;   1. Wizard branding. The branded bitmaps are wired up in
;      electron-builder.config.ts (installerHeader / installerSidebar); the
;      defines below give every page the product's own copy.
;   2. Font install. Installs build/fonts into the local font store:
;        - per-user install   -> %LOCALAPPDATA%\Microsoft\Windows\Fonts + HKCU
;        - all-users install  -> %WINDIR%\Fonts + HKLM (installer is elevated)
;      Windows 10 1809+ supports per-user fonts, so the default (per-user) path
;      needs no administrator rights.
;
; The installer is pinned to Simplified Chinese (nsis.installerLanguages), so the
; literals below are intentionally Chinese; keep this file UTF-8 (no BOM).

; Prefix the message constants: WinMessages.nsh (pulled in by MUI2) defines the
; unprefixed names later, and a second !define would abort the compile.
!define ELEBUILD_HWND_BROADCAST 0xFFFF
!define ELEBUILD_WM_FONTCHANGE 0x001D

; ---------------------------------------------------------------------------
; Wizard copy
;
; MUI2 reads these defines while the pages are inserted, which happens after
; this file is included, so they have to stay at file level. Values are single
; lines on purpose: NSIS strings cannot span lines and `\` continuation would
; carry the leading indentation into the label.
; ---------------------------------------------------------------------------
!define MUI_ABORTWARNING
!define MUI_ABORTWARNING_TEXT "安装尚未完成，确定要退出安装程序吗？"
!define MUI_UNABORTWARNING_TEXT "卸载尚未完成，确定要退出卸载程序吗？"

!ifndef BUILD_UNINSTALLER
  !define MUI_WELCOMEPAGE_TITLE "欢迎安装 ${PRODUCT_NAME}"
  !define MUI_WELCOMEPAGE_TEXT "${PRODUCT_NAME} 是创作者的一站式资源工作站，集素材管理、视频播放与多端同步于一身。$\r$\n$\r$\n安装程序会复制程序文件、注册随包的显示字体，并创建桌面与开始菜单快捷方式。$\r$\n$\r$\n点击「下一步」继续。"

  !define MUI_DIRECTORYPAGE_TEXT_TOP "安装程序将把 ${PRODUCT_NAME} 安装到下面的文件夹。$\r$\n如需更换位置，点击「浏览」或直接编辑路径。"
  !define MUI_DIRECTORYPAGE_TEXT_DESTINATION "安装位置"

  !define MUI_FINISHPAGE_TITLE "安装完成"
  !define MUI_FINISHPAGE_TEXT "${PRODUCT_NAME} ${VERSION} 已安装完成。$\r$\n程序位置：$INSTDIR$\r$\n桌面与开始菜单快捷方式已创建，随时可以启动。"
  !define MUI_FINISHPAGE_RUN_TEXT "立即启动 ${PRODUCT_NAME}"
!else
  !define MUI_UNWELCOMEPAGE_TITLE "卸载 ${PRODUCT_NAME}"
  !define MUI_UNWELCOMEPAGE_TEXT "卸载程序将移除 ${PRODUCT_NAME} 的程序文件与快捷方式。$\r$\n$\r$\n本地账号缓存与偏好设置会保留，重新安装后可继续使用。$\r$\n$\r$\n点击「卸载」开始。"
  !define MUI_UNFINISHPAGE_TITLE "已卸载 ${PRODUCT_NAME}"
  !define MUI_UNFINISHPAGE_TEXT "${PRODUCT_NAME} 已从本机移除。$\r$\n$\r$\n感谢你的使用，期待下次再见。"
!endif

; electron-builder's assisted installer has no welcome page; add a branded one
; and skip it during auto-update (electron-updater passes /updated) so the user
; lands straight on the install directory page.
!macro customWelcomePage
  !insertmacro skipPageIfUpdated
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customInstall
  InitPluginsDir

  ; Stage all font files in the installer's temp dir instead of $INSTDIR.
  ; Files are filtered by extension while registering below.
  CreateDirectory "$PLUGINSDIR\fonts"
  SetOutPath "$PLUGINSDIR\fonts"
  File /nonfatal "${BUILD_RESOURCES_DIR}\fonts\*.*"

  ${if} $installMode == "all"
    ; Machine-wide install: system font directory, registry value is the file name.
    CreateDirectory "$WINDIR\Fonts"
    FindFirst $0 $1 "$PLUGINSDIR\fonts\*.*"
    elebuild_font_loop_all:
      StrCmp $1 "" elebuild_font_done_all
      StrCpy $3 $1 4 -4
      StrCmp $3 ".ttf" elebuild_font_copy_all
      StrCmp $3 ".otf" elebuild_font_copy_all
      Goto elebuild_font_next_all

      elebuild_font_copy_all:
        CopyFiles /SILENT "$PLUGINSDIR\fonts\$1" "$WINDIR\Fonts"
        StrCpy $2 $1 -4
        WriteRegStr HKLM "Software\Microsoft\Windows NT\CurrentVersion\Fonts" "$2 (TrueType)" "$1"
      elebuild_font_next_all:
        FindNext $0 $1
        Goto elebuild_font_loop_all
    elebuild_font_done_all:
    FindClose $0
  ${else}
    ; Per-user install (default): per-user font directory, registry value is the full path.
    CreateDirectory "$LOCALAPPDATA\Microsoft\Windows\Fonts"
    FindFirst $0 $1 "$PLUGINSDIR\fonts\*.*"
    elebuild_font_loop_user:
      StrCmp $1 "" elebuild_font_done_user
      StrCpy $3 $1 4 -4
      StrCmp $3 ".ttf" elebuild_font_copy_user
      StrCmp $3 ".otf" elebuild_font_copy_user
      Goto elebuild_font_next_user

      elebuild_font_copy_user:
        CopyFiles /SILENT "$PLUGINSDIR\fonts\$1" "$LOCALAPPDATA\Microsoft\Windows\Fonts"
        StrCpy $2 $1 -4
        WriteRegStr HKCU "Software\Microsoft\Windows NT\CurrentVersion\Fonts" "$2 (TrueType)" "$LOCALAPPDATA\Microsoft\Windows\Fonts\$1"
      elebuild_font_next_user:
        FindNext $0 $1
        Goto elebuild_font_loop_user
    elebuild_font_done_user:
    FindClose $0
  ${endif}

  ; Tell running applications that the font list changed.
  SendMessage ${ELEBUILD_HWND_BROADCAST} ${ELEBUILD_WM_FONTCHANGE} 0 0 /TIMEOUT=2000

  SetOutPath $INSTDIR
!macroend
