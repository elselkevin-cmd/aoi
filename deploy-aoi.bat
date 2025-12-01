@echo off
echo ================================================
echo   A.O.I. Deployment nach Proxmox
echo ================================================
echo.

cd /d C:\Windows\A.O.I

echo [1/5] Erstelle Archiv ohne node_modules...
tar --exclude=node_modules --exclude=.git --exclude=.netlify --exclude=netlify.toml --exclude=.gitignore --exclude=package-lock.json -czf aoi-deploy.tar.gz *

if %errorlevel% neq 0 (
    echo FEHLER: Archiv konnte nicht erstellt werden!
    pause
    exit /b 1
)

echo [2/5] Lade Archiv zu Proxmox hoch...
scp aoi-deploy.tar.gz root@192.168.6.11:/root/

if %errorlevel% neq 0 (
    echo FEHLER: Upload fehlgeschlagen!
    pause
    exit /b 1
)

echo [3/5] Entpacke und installiere auf Proxmox...
ssh root@192.168.6.11 "cd /root && rm -rf aoi && mkdir -p aoi && tar -xzf aoi-deploy.tar.gz -C aoi/ && cd aoi && npm install --production && pm2 stop aoi 2>/dev/null; pm2 delete aoi 2>/dev/null; pm2 start server.js --name aoi && pm2 save"

if %errorlevel% neq 0 (
    echo FEHLER: Installation auf Proxmox fehlgeschlagen!
    pause
    exit /b 1
)

echo [4/5] Räume lokales Archiv auf...
del aoi-deploy.tar.gz

echo [5/5] Fertig!
echo.
echo ================================================
echo   A.O.I. läuft jetzt auf:
echo   http://192.168.6.11:3000
echo ================================================
echo.
pause