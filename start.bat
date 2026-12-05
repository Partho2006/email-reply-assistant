@echo off
cd /d "%~dp0"
start "Mailcraft backend" cmd /k "cd backend && mvn spring-boot:run"
cd frontend
if not exist node_modules call npm install
call npm run dev
