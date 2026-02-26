# Deployment Fix for CORS Issue

## 🚨 IMMEDIATE ACTION REQUIRED

The CORS code has been updated locally, but you need to deploy it to Vercel and configure environment variables.

## Step-by-Step Deployment Guide

### 1️⃣ Deploy Backend Code to Vercel

```powershell
# In the backend folder
cd backend
git add .
git commit -m "Fix CORS configuration for production"
git push origin master
```

**OR** if using Vercel CLI:
```powershell
cd backend
vercel --prod
```

### 2️⃣ Configure Backend Environment Variables in Vercel

Go to: https://vercel.com/your-username/advance-inventory-system-backend/settings/environment-variables

**Add these environment variables:**

| Variable Name | Value |
|--------------|-------|
| `CORS_ORIGIN` | `https://advance-inventory-system.vercel.app` |
| `MONGO_URL` | `your-mongodb-connection-string` |
| `JWT_SECRET` | `your-secret-key-min-32-chars` |
| `NODE_ENV` | `production` |
| `PORT` | `5000` |

**⚠️ CRITICAL:** After adding/updating environment variables, you MUST redeploy:
- Click "Redeploy" button in Vercel dashboard, OR
- Make a small change and push to trigger new deployment

### 3️⃣ Configure Frontend Environment Variables in Vercel

Go to: https://vercel.com/your-username/advance-inventory-system/settings/environment-variables

**Add this environment variable:**

| Variable Name | Value |
|--------------|-------|
| `REACT_APP_API_URL` | `https://advance-inventory-system-backend.vercel.app/api` |

**Note:** Notice the `/api` at the end!

Then **Redeploy** the frontend as well.

### 4️⃣ Deploy Frontend Code

```powershell
cd frontend
git add .
git commit -m "Fix API configuration for production"
git push origin master
```

---

## 🧪 Testing After Deployment

1. **Wait 2-3 minutes** for both deployments to complete
2. **Clear your browser cache** (Ctrl+F5 or Cmd+Shift+R)
3. Open browser DevTools (F12) → Console tab
4. Go to: `https://advance-inventory-system.vercel.app`
5. Try to login
6. **Should work without CORS errors!**

---

## 🔍 Verification Checklist

Before testing, verify:

### Backend Vercel Dashboard:
- ✅ Latest deployment shows your commit with "Fix CORS configuration"
- ✅ Environment variable `CORS_ORIGIN` is set to `https://advance-inventory-system.vercel.app`
- ✅ Deployment status is "Ready"

### Frontend Vercel Dashboard:
- ✅ Latest deployment shows your commit with "Fix API configuration"
- ✅ Environment variable `REACT_APP_API_URL` is set to your backend URL + `/api`
- ✅ Deployment status is "Ready"

---

## 🐛 Still Getting CORS Error?

If CORS error persists after following all steps:

### Check Backend Logs:
1. Go to Vercel → Backend Project → Deployments → Latest
2. Click "View Function Logs"
3. Look for messages starting with `CORS blocked origin:`
4. Verify the blocked origin matches your frontend URL exactly

### Common Issues:

#### ❌ Issue: Environment variables not applied
**Solution:** After adding/changing env vars, you MUST click "Redeploy" in Vercel

#### ❌ Issue: Wrong URL format
**Ensure:**
- Backend `CORS_ORIGIN` = `https://advance-inventory-system.vercel.app` (no trailing slash)
- Frontend `REACT_APP_API_URL` = `https://advance-inventory-system-backend.vercel.app/api` (with `/api`)

#### ❌ Issue: Deployment failed
**Check:**
- Vercel deployment logs for errors
- Ensure `vercel.json` files are included in git
- Ensure `package.json` has all dependencies

#### ❌ Issue: Old code still running
**Solution:**
- Clear browser cache completely
- Try in incognito/private browsing mode
- Check deployment timestamp matches your latest commit

---

## 📞 Quick Debug Commands

### Test Backend is Running:
```bash
curl https://advance-inventory-system-backend.vercel.app/health
```

Should return:
```json
{
  "message": "Server is running",
  "timestamp": "...",
  "dbConnected": true
}
```

### Test CORS Headers:
```bash
curl -H "Origin: https://advance-inventory-system.vercel.app" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     -v \
     https://advance-inventory-system-backend.vercel.app/api/auth/login
```

Should see in response:
```
Access-Control-Allow-Origin: https://advance-inventory-system.vercel.app
Access-Control-Allow-Credentials: true
```

---

## 📋 Quick Action Summary

1. ✅ Code changes made (already done)
2. ⏳ Commit and push changes
3. ⏳ Set `CORS_ORIGIN` in backend Vercel dashboard
4. ⏳ Set `REACT_APP_API_URL` in frontend Vercel dashboard
5. ⏳ Redeploy both projects
6. ⏳ Clear cache and test

**Estimated time:** 5-10 minutes

---

## 🎯 Expected Result

After completing all steps:
- ✅ No CORS errors in browser console
- ✅ Login works smoothly
- ✅ All API calls succeed
- ✅ Both local development and production work

---

## 💡 Pro Tip

Add this to your deployment workflow:
1. Always set environment variables before first deployment
2. Use `.env.example` files as reference
3. Keep local `.env` in `.gitignore`
4. Document all required env vars in README
