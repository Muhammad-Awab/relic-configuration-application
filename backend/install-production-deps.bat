@echo off
echo =====================================
echo Installing Production Dependencies
echo =====================================

cd backend

echo Installing backend dependencies...
call npm install

echo.
echo Installing production security packages...
call npm install helmet express-rate-limit compression express-async-errors

echo.
echo Installing logging and validation packages...
call npm install morgan joi

echo.
echo Installing Redis (optional, for caching)...
call npm install redis

echo.
echo =====================================
echo Installation Complete!
echo =====================================
echo.
echo Next steps:
echo 1. Copy .env.example to .env
echo 2. Configure your environment variables
echo 3. Start the server: npm start
echo.
pause
