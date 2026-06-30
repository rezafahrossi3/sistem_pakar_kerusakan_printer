@echo off
cd /d "%~dp0"
title Sistem Pakar Printer - SQLite

echo Menjalankan Sistem Pakar Printer dengan Database SQLite lokal...
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js / npm belum terinstall.
  echo Install Node.js LTS terlebih dahulu, lalu jalankan file ini lagi.
  pause
  exit /b
)

if not exist "node_modules" (
  echo node_modules belum ada. Menginstall dependency terlebih dahulu...
  npm install
  if errorlevel 1 (
    echo Gagal npm install. Cek koneksi internet atau instalasi Node.js.
    pause
    exit /b
  )
)

npm start
pause
