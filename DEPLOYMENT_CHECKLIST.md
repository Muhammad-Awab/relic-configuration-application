# Production Deployment Checklist

Use this checklist before deploying to production.

## Pre-Deployment Checklist

### Code & Dependencies
- [ ] All dependencies installed: `npm install`
- [ ] No security vulnerabilities: `npm audit`
- [ ] Code linting passes (if applicable)
- [ ] All tests pass (if applicable)
- [ ] Git repository is up to date

### Configuration
- [ ] `.env` file created from `.env.example`
- [ ] `JWT_SECRET` changed to strong random value
- [ ] `MONGO_URL` points to production database
- [ ] `NODE_ENV=production` set
- [ ] `CORS_ORIGIN` configured with production URL
- [ ] `PORT` configured correctly
- [ ] Rate limit values reviewed and adjusted
- [ ] Log level set appropriately

### Database
- [ ] MongoDB server running and accessible
- [ ] Database user created with proper permissions
- [ ] Database authentication enabled
- [ ] Connection string tested
- [ ] Indexes will be created automatically (via Mongoose)
- [ ] Backup strategy in place
- [ ] Database firewall rules configured

### Security
- [ ] HTTPS/SSL certificate installed
- [ ] Firewall rules configured
- [ ] Only necessary ports open (MongoDB, API)
- [ ] Strong passwords used everywhere
- [ ] API keys and secrets stored in environment variables
- [ ] CORS whitelist configured
- [ ] Rate limiting enabled
- [ ] Helmet security headers active

### Server Setup
- [ ] Node.js >= 14.0.0 installed
- [ ] PM2 installed globally: `npm install -g pm2`
- [ ] Sufficient disk space (>10GB recommended)
- [ ] Sufficient RAM (>2GB recommended)
- [ ] Web server configured (Nginx/Apache for frontend)

## Deployment Steps

### 1. Backend Deployment
```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Start with PM2
pm2 start server.js --name inventory-api -i max

# Save PM2 configuration
pm2 save

# Set PM2 to start on boot
pm2 startup

# Check status
pm2 status
pm2 logs inventory-api
```

### 2. Frontend Deployment
```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create production build
npm run build

# Deploy build folder to web server
# (Copy contents of build/ to your web server's document root)
```

### 3. Web Server Configuration

**Nginx Example:**
```bash
# Edit nginx config
sudo nano /etc/nginx/sites-available/inventory

# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

## Post-Deployment Verification

### Immediate Checks (within 5 minutes)
- [ ] Server is running: `pm2 status`
- [ ] No errors in logs: `pm2 logs inventory-api`
- [ ] Health endpoint responds: `curl http://localhost:5000/health`
- [ ] Database connection successful (check logs)
- [ ] Frontend loads without errors
- [ ] Can login as superadmin
- [ ] Can view dashboard

### Functional Tests (within 30 minutes)
- [ ] User registration works
- [ ] User login works
- [ ] Shop creation works
- [ ] Product creation works
- [ ] Product listing loads
- [ ] Product search works
- [ ] Transaction creation works
- [ ] Analytics dashboard loads
- [ ] Reports generate correctly
- [ ] QR code generation works (if used)

### Performance Tests (within 1 hour)
- [ ] Response time < 100ms for simple queries
- [ ] Response time < 500ms for analytics
- [ ] Page loads quickly (< 2 seconds)
- [ ] No memory leaks observed
- [ ] CPU usage reasonable (< 70% under load)
- [ ] Database queries optimized (check slow query log)

### Security Tests
- [ ] Rate limiting works (test rapid requests)
- [ ] Invalid tokens rejected
- [ ] Unauthorized access blocked
- [ ] CORS prevents unauthorized origins
- [ ] SQL injection tests fail (database validates input)
- [ ] XSS attempts blocked (React escapes by default)

## Monitoring Setup

### Application Monitoring
```bash
# Real-time monitoring
pm2 monit

# Check logs
pm2 logs inventory-api --lines 100

# Memory/CPU usage
pm2 status
```

### Database Monitoring
```bash
# MongoDB statistics
mongostat --host localhost:27017

# Top operations
mongotop --host localhost:27017

# Check slow queries
db.setProfilingLevel(1, { slowms: 100 })
```

### Log Rotation
```bash
# Configure logrotate for PM2
pm2 install pm2-logrotate

# Configure custom logs
sudo nano /etc/logrotate.d/inventory
```

## Rollback Procedure

If critical issues occur:

### 1. Immediate Rollback
```bash
# Stop current version
pm2 stop inventory-api

# Revert code
git checkout <previous-commit>

# Restart
pm2 restart inventory-api
```

### 2. Database Rollback (if needed)
```bash
# Restore from backup
mongorestore --db inventory-management /backup/date/
```

### 3. Notify Team
- [ ] Alert team of rollback
- [ ] Document issues encountered
- [ ] Plan fix and redeployment

## Maintenance Schedule

### Daily
- [ ] Check error logs
- [ ] Monitor system resources
- [ ] Verify backups completed

### Weekly
- [ ] Review slow query logs
- [ ] Check disk space
- [ ] Update dependencies (minor)
- [ ] Review security logs

### Monthly
- [ ] Full system backup
- [ ] Performance analysis
- [ ] Security audit
- [ ] Update dependencies (major)

## Emergency Contacts

Document your contacts:
- **System Administrator**: _______________
- **Database Administrator**: _______________
- **Development Team Lead**: _______________
- **DevOps Engineer**: _______________
- **Hosting Provider Support**: _______________

## Important URLs

Document your URLs:
- **Production API**: _______________
- **Production Frontend**: _______________
- **Database Admin**: _______________
- **Monitoring Dashboard**: _______________
- **CI/CD Pipeline**: _______________

## Backup Information

Document your backup strategy:
- **Backup Location**: _______________
- **Backup Frequency**: _______________
- **Retention Period**: _______________
- **Last Backup Verified**: _______________
- **Restore Procedure**: _______________

## Performance Benchmarks

Document baseline performance:
- **Average Response Time**: _______________
- **Peak Concurrent Users**: _______________
- **Database Query Time**: _______________
- **Memory Usage**: _______________
- **CPU Usage**: _______________

## Known Issues

Document any known issues or workarounds:
1. _______________
2. _______________
3. _______________

## Post-Deployment Notes

Document any observations:
- Deployment Date: _______________
- Deployed By: _______________
- Any Issues: _______________
- Performance Notes: _______________
- User Feedback: _______________

---

**Deployment Status**: ⬜ Not Started | ⬜ In Progress | ⬜ Completed | ⬜ Rolled Back

**Sign-off**:
- [ ] Technical Lead: _______________ Date: _______________
- [ ] Operations: _______________ Date: _______________
- [ ] QA: _______________ Date: _______________
