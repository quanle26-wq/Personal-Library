@echo off
setlocal
title Personal Library
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -OpenBrowser
if errorlevel 1 (
  echo.
  echo Khong the khoi dong Personal Library.
  pause
)
