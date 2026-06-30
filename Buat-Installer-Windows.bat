@echo off
cd /d "%~dp0"
title Buat Installer EXE Sistem Pakar Printer - SQLite

echo Membuat installer Windows untuk Sistem Pakar Printer SQLite...
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js / npm belum terinstall.
  echo Install Node.js LTS terlebih dahulu, lalu jalankan file ini lagi.
  pause
  exit /b
)

if not exist "node_modules" (
  echo Menginstall dependency terlebih dahulu...
  npm install
  if errorlevel 1 (
    echo Gagal npm install. Cek koneksi internet atau instalasi Node.js.
    pause
    exit /b
  )
)

echo.
echo Menjalankan build EXE...
npm run build

if errorlevel 1 (
  echo Build gagal. Cek pesan error di atas.
) else (
  echo Build selesai. Hasil installer ada di folder dist.
)

pause
