@echo off
echo ==========================================
echo    ANALITIKA UYGULAMASI BASLATILIYOR
echo ==========================================
echo.

REM Backend'i ayri bir pencerede baslat
echo [1/2] Arkaplan sunucusu (Backend) baslatiliyor...
start "Analitika Backend" cmd /k "echo Backend Calisiyor... && cd backend && venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"

REM 2 saniye bekle (Backend'in ayaga kalkmasi icin)
timeout /t 2 /nobreak > nul

REM Frontend'i ayri bir pencerede baslat
echo [2/2] On yuz sunucusu (Frontend) baslatiliyor...
start "Analitika Frontend" cmd /k "echo Frontend Calisiyor... && cd frontend && npm.cmd run dev"

echo.
echo ==========================================
echo    ISLEM TAMAMLANDI
echo ==========================================
echo.
echo Uygulama terminalde acilan iki pencerede calisacaktir.
echo.
echo 1. Backend: http://127.0.0.1:8000
echo 2. Frontend: http://localhost:5173 
echo.
echo Uygulamayi gormek icin tarayicidan yukaridaki Frontend 
echo adresine gidebilirsiniz.
echo.
pause
