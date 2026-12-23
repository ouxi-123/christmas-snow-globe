@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
chcp 65001 >nul
rem Read the letter as data only. Leave the original index.html untouched.
powershell.exe -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $utf8=[Text.UTF8Encoding]::new($false,$true); $page=[IO.File]::ReadAllText('index.html',$utf8); if(-not $page.Contains('file:gift.txt')){throw 'Missing gift marker in index.html'}; $text=[IO.File]::ReadAllText('gift.txt',$utf8); $gift=[Convert]::ToBase64String($utf8.GetBytes($text)); [IO.File]::WriteAllText('Christmas.html',$page.Replace('file:gift.txt',$gift),$utf8)"
if errorlevel 1 (
  echo 请先完整解压，确认 gift.txt 是 UTF-8 文本，并和 index.html 放在一起。
  pause
  popd
  exit /b 1
)
if /i not "%~1"=="--no-open" start "" "Christmas.html"
popd
