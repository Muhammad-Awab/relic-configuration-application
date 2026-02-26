# CORS Configuration Guide

## Understanding the CORS Error

The CORS (Cross-Origin Resource Sharing) error occurs when:
- Your frontend (https://advance-inventory-system.vercel.app) tries to access
- Your backend (https://advance-inventory-system-backend.vercel.app)
- The backend doesn't explicitly allow the frontend's origin

## What We Fixed

### Backend Changes (backend/server.js)
✅ Dynamic origin handling that supports multiple domains
✅ Automatic support for localhost (dev) + production URLs
✅ Proper preflight request handling
✅ Enhanced logging for debugging CORS issues

### Frontend Changes
✅ Consistent API URL usage across all components
✅ Environment variable configuration for flexibility
✅ Proper headers configuration in vercel.json

## Deployment Checklist

### 1. Backend Deployment on Vercel

#### Set Environment Variables in Vercel Dashboard:
```bash
# Required
MONGO_URL=mongodb+srv://your-connection-string
JWT_SECRET=your-super-secret-jwt-key-minimum-32-chars
NODE_ENV=production

# CORS Configuration
CORS_ORIGIN=https://advance-inventory-system.vercel.app
```

**Important**: 
- Go to your Vercel project → Settings → Environment Variables
- Add `CORS_ORIGIN` with value: `https://advance-inventory-system.vercel.app`
- If you have multiple frontend domains, separate with commas:
  ```
  CORS_ORIGIN=https://advance-inventory-system.vercel.app,https://your-custom-domain.com
  ```

### 2. Frontend Deployment on Vercel

#### Set Environment Variables in Vercel Dashboard:
```bash
REACT_APP_API_URL=https://advance-inventory-system-backend.vercel.app/api
```

**Steps**:
1. Go to your Vercel frontend project → Settings → Environment Variables
2. Add `REACT_APP_API_URL` with your backend URL (including `/api`)
3. Redeploy the frontend after adding the environment variable

### 3. Local Development Setup

#### Backend (.env file):
```bash
CORS_ORIGIN=http://localhost:3000
# or if using Vite:
# CORS_ORIGIN=http://localhost:5173
```

#### Frontend (.env file):
```bash
REACT_APP_API_URL=http://localhost:5000/api
```

## Testing Your Setup

### Test Locally:
1. Start backend: `cd backend && npm start`
2. Start frontend: `cd frontend && npm start`
3. Try logging in - should work without CORS errors

### Test Production:
1. Open browser DevTools (F12) → Console tab
2. Go to your deployed frontend URL
3. Try logging in
4. Check for CORS errors - should be none!

### Debug CORS Issues:
If you still see CORS errors, check the backend logs in Vercel:
1. Go to Vercel → Your Backend Project → Deployments → Latest → View Function Logs
2. Look for messages like: `CORS blocked origin: https://...`
3. Make sure the origin matches exactly what's in your `CORS_ORIGIN` env variable

## Common Mistakes to Avoid

❌ **Forgetting to set environment variables in Vercel**
   → Always set CORS_ORIGIN in backend and REACT_APP_API_URL in frontend

❌ **Typos in URLs**
   → Make sure CORS_ORIGIN exactly matches your frontend URL (including https://)

❌ **Not redeploying after changing environment variables**
   → Vercel requires a redeploy to pick up new environment variables

❌ **Missing /api in frontend API URL**
   → Should be: `https://your-backend.vercel.app/api` (with /api)

❌ **Trailing slashes inconsistency**
   → Don't use trailing slashes in CORS_ORIGIN

## Verification Commands

### Check Backend CORS Configuration:
```bash
# In backend folder
node -e "require('dotenv').config(); console.log('CORS_ORIGIN:', process.env.CORS_ORIGIN)"
```

### Check Frontend API URL:
```bash
# In frontend folder
node -e "require('dotenv').config(); console.log('API URL:', process.env.REACT_APP_API_URL)"
```

## Quick Fix If Still Failing

1. **Clear browser cache and cookies**
2. **Hard refresh** (Ctrl+F5 or Cmd+Shift+R)
3. **Check Vercel environment variables** are set correctly
4. **Redeploy both frontend and backend** after setting env vars
5. **Test with Incognito/Private window** to rule out cache issues

## Support

If CORS errors persist after following this guide:
1. Check the browser console for the specific error message
2. Check Vercel backend logs for "CORS blocked origin" messages
3. Verify environment variables match exactly (no extra spaces, correct protocol)
4. Ensure both deployments are using the latest code

## Security Notes

- The current CORS configuration allows credentials (cookies/auth headers)
- Only explicitly allowed origins can access the API
- Localhost origins are automatically allowed for development
- Add custom domains to CORS_ORIGIN as needed (comma-separated)
