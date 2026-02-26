@echo off
echo ========================================
echo   CORS FIX - DEPLOYMENT SCRIPT
echo ========================================
echo.

echo [1/4] Adding changes to git...
git add .
if %errorlevel% neq 0 (
    echo ERROR: Git add failed
    pause
    exit /b 1
)

echo [2/4] Committing changes...
git commit -m "Fix CORS configuration for Vercel deployment"
if %errorlevel% neq 0 (
    echo ERROR: Git commit failed
    pause
    exit /b 1
)

echo [3/4] Pushing to remote repository...
git push origin master
if %errorlevel% neq 0 (
    echo ERROR: Git push failed
    pause
    exit /b 1
)

echo.
echo ========================================
echo   CODE DEPLOYED SUCCESSFULLY!
echo ========================================
echo.
echo NEXT STEPS (CRITICAL):
echo.
echo 1. Go to Vercel BACKEND Dashboard:
echo    https://vercel.com/dashboard
echo.
echo 2. Navigate to: advance-inventory-system-backend
echo    - Settings ^> Environment Variables
echo    - Add: CORS_ORIGIN = https://advance-inventory-system.vercel.app
echo    - Click "Save"
echo    - Click "Redeploy" button
echo.
echo 3. Navigate to: advance-inventory-system (FRONTEND)
echo    - Settings ^> Environment Variables
echo    - Add: REACT_APP_API_URL = https://advance-inventory-system-backend.vercel.app/api
echo    - Click "Save"
echo    - Click "Redeploy" button
echo.
echo 4. Wait 2-3 minutes for deployments to complete
echo.
echo 5. Test your app (clear cache with Ctrl+F5)
echo.
echo ========================================
echo   See DEPLOY_NOW.md for detailed guide
echo ========================================
echo.
pause
