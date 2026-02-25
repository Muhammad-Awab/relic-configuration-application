# Inventory Management System - Production Deployment Guide

## Overview
This is a production-ready inventory management system built with Node.js, Express, MongoDB, and React. The system has been optimized for high performance, security, and scalability.

## Features
- Multi-tenant support with shop-based segregation
- Role-based access control (Superadmin, Admin, Shopkeeper)
- Multiple business types (Product, Clothing, Recipe, Wholesale)
- Real-time analytics and reporting
- Transaction management
- Inventory tracking
- QR code generation and scanning

## Production Optimizations

### Backend Optimizations
1. **Security**
   - Helmet.js for security headers
   - Rate limiting on all routes
   - Stricter rate limiting on auth endpoints
   - Input validation and sanitization
   - JWT token expiration handling

2. **Performance**
   - Database connection pooling (20 connections)
   - Lean queries for read operations
   - Aggregation pipeline optimization
   - Pagination on all list endpoints
   - Response compression (gzip)
   - Query timeouts (5 seconds)
   - Bulk operations where applicable

3. **Database**
   - Compound indexes on frequently queried fields
   - Lean() for read-only operations
   - Connection retry logic
   - Graceful connection handling

4. **Error Handling**
   - Centralized error handler
   - Async error catching
   - Proper HTTP status codes
   - Detailed logging in development
   - User-friendly messages in production

5. **Logging**
   - Morgan for HTTP request logging
   - Custom logger utility
   - Log rotation by date
   - Separate log files for errors, warnings, and info

## Prerequisites

- Node.js >= 14.0.0
- npm >= 6.0.0
- MongoDB >= 4.4
- Redis (optional, for caching)

## Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd "Code Veersion 1"
```

### 2. Install backend dependencies
```bash
cd backend
npm install
```

### 3. Install frontend dependencies
```bash
cd ../frontend
npm install
```

### 4. Configure environment variables

Create a `.env` file in the backend directory:

```env
# Database
MONGO_URL=mongodb://localhost:27017/inventory-management
MONGO_POOL_SIZE=20

# Server
PORT=5000
NODE_ENV=production

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS
CORS_ORIGIN=http://localhost:3000,https://yourdomain.com

# Logging
LOG_LEVEL=info
```

**IMPORTANT**: Change `JWT_SECRET` to a strong, random secret in production!

## Production Deployment

### Option 1: Traditional Server Deployment

#### Backend Deployment

1. **Install PM2 for process management**
```bash
npm install -g pm2
```

2. **Start the application**
```bash
cd backend
pm2 start server.js --name inventory-api -i max
```

3. **Configure PM2 to start on system boot**
```bash
pm2 startup
pm2 save
```

4. **Monitor the application**
```bash
pm2 monit
pm2 logs inventory-api
```

#### Frontend Deployment

1. **Build the React app**
```bash
cd frontend
npm run build
```

2. **Serve using Nginx or Apache**

Example Nginx configuration:
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    root /path/to/frontend/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option 2: Docker Deployment

(Docker configuration can be added if needed)

### Option 3: Cloud Deployment (Heroku, AWS, DigitalOcean, etc.)

#### Heroku Example:

1. **Install Heroku CLI**
2. **Login and create app**
```bash
heroku login
heroku create your-app-name
```

3. **Add MongoDB addon**
```bash
heroku addons:create mongolab:sandbox
```

4. **Set environment variables**
```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your_secret_here
```

5. **Deploy**
```bash
git push heroku main
```

## Database Setup

### MongoDB Configuration

1. **Create database user with proper permissions**
```javascript
use admin
db.createUser({
  user: "inventory_user",
  pwd: "secure_password",
  roles: [
    { role: "readWrite", db: "inventory-management" }
  ]
})
```

2. **Create indexes** (Done automatically via Mongoose schemas)

3. **Enable MongoDB authentication** (in production)

### Database Backup

Set up automated backups:
```bash
# Daily backup script
mongodump --db inventory-management --out /backup/$(date +%Y%m%d)
```

## Security Checklist

- [ ] Change default JWT_SECRET
- [ ] Enable HTTPS/SSL
- [ ] Configure CORS properly
- [ ] Set up firewall rules
- [ ] Enable MongoDB authentication
- [ ] Use environment variables for sensitive data
- [ ] Implement rate limiting (already done)
- [ ] Enable helmet security headers (already done)
- [ ] Regular security updates
- [ ] Monitor logs for suspicious activity

## Performance Monitoring

### Recommended Tools

1. **PM2 Monitoring**
```bash
pm2 monitor
```

2. **MongoDB Monitoring**
```bash
mongostat
mongotop
```

3. **Application Performance Monitoring (APM)**
   - New Relic
   - DataDog
   - AppDynamics

## Scaling Strategies

### Vertical Scaling
- Increase server resources (CPU, RAM)
- Optimize MongoDB indexes
- Use Redis for caching

### Horizontal Scaling
- Load balancer (Nginx, HAProxy)
- Multiple Node.js instances with PM2 cluster mode
- MongoDB replica sets
- Redis cluster for session management

## Maintenance

### Regular Tasks

1. **Daily**
   - Monitor error logs
   - Check application performance
   - Verify backup completion

2. **Weekly**
   - Review security logs
   - Update dependencies (minor versions)
   - Database optimization

3. **Monthly**
   - Full system backup
   - Security audit
   - Performance analysis
   - Update dependencies (major versions)

### Log Rotation

Configure log rotation to prevent disk space issues:

```bash
# Example logrotate configuration
/path/to/app/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    missingok
}
```

## API Rate Limits

Default rate limits:
- Global: 100 requests per 15 minutes
- Auth endpoints: 5 requests per 15 minutes
- API endpoints: 50 requests per minute

Adjust in `.env` if needed.

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check MongoDB is running
   - Verify connection string
   - Check firewall rules

2. **High Memory Usage**
   - Check for memory leaks
   - Increase server resources
   - Optimize queries

3. **Slow API Responses**
   - Check database indexes
   - Review query performance
   - Enable caching
   - Check network latency

### Debug Mode

Enable debug logging:
```bash
LOG_LEVEL=debug npm start
```

## Support

For issues and questions:
- Check logs in `/backend/logs`
- Review error messages
- Check MongoDB logs

## License

[Your License Here]

## Version History

- v1.0.0 - Initial production-ready release
  - Optimized database queries
  - Added rate limiting
  - Implemented pagination
  - Enhanced security
  - Added comprehensive error handling
