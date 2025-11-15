# Production Deployment Guide

## Prerequisites

1. **Server Requirements**

   - Node.js 18+
   - 4GB+ RAM
   - 20GB+ storage
   - SSL certificate

2. **Database**

   - MongoDB Atlas cluster with vector search enabled
   - Properly configured indexes

3. **API Keys**
   - Mistral AI API key
   - Groq API key

## Environment Setup

1. **Clone Repository**

   ```bash
   git clone <repository-url>
   cd user-stories-search-system
   ```

2. **Install Dependencies**

   ```bash
   npm install --production
   ```

3. **Environment Configuration**

   ```bash
   cp .env.example .env
   # Edit .env with production values
   ```

4. **Build Assets**
   ```bash
   npm run build:css
   ```

## Environment Variables

```env
# Production Settings
NODE_ENV=production
PORT=3000

# Database
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/
DB_NAME=rag_userstories
COLLECTION_NAME=stories
INDEX_NAME=Vector_Index

# API Keys
MISTRAL_API_KEY=your_production_mistral_key
GROQ_API_KEY=your_production_groq_key

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=warn
LOG_FILE=logs/production.log
```

## MongoDB Atlas Setup

1. **Create Vector Search Index**

   ```json
   {
     "fields": [
       {
         "type": "vector",
         "path": "embedding",
         "numDimensions": 1024,
         "similarity": "cosine"
       },
       {
         "type": "filter",
         "path": "projectName"
       },
       {
         "type": "filter",
         "path": "priority"
       }
     ]
   }
   ```

2. **Create Text Search Index** (Optional for BM25)
   ```json
   {
     "mappings": {
       "dynamic": false,
       "fields": {
         "text": { "type": "string" },
         "summary": { "type": "string" },
         "storyId": { "type": "string" },
         "projectName": { "type": "string" }
       }
     }
   }
   ```

## Deployment Options

### Option 1: PM2 (Recommended)

1. **Install PM2**

   ```bash
   npm install -g pm2
   ```

2. **Create ecosystem.config.js**

   ```javascript
   module.exports = {
     apps: [
       {
         name: "user-stories-search",
         script: "src/server.js",
         instances: "max",
         exec_mode: "cluster",
         env: {
           NODE_ENV: "production",
           PORT: 3000,
         },
         error_file: "logs/err.log",
         out_file: "logs/out.log",
         log_file: "logs/combined.log",
         time: true,
       },
     ],
   };
   ```

3. **Start Application**
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

### Option 2: Docker

1. **Create Dockerfile**

   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install --production
   COPY . .
   RUN npm run build:css
   EXPOSE 3000
   CMD ["npm", "start"]
   ```

2. **Build and Run**
   ```bash
   docker build -t user-stories-search .
   docker run -d --name uss-app -p 3000:3000 --env-file .env user-stories-search
   ```

### Option 3: Systemd Service

1. **Create service file**

   ```bash
   sudo nano /etc/systemd/system/user-stories-search.service
   ```

2. **Service configuration**

   ```ini
   [Unit]
   Description=User Stories Search System
   After=network.target

   [Service]
   Type=simple
   User=www-data
   WorkingDirectory=/path/to/app
   ExecStart=/usr/bin/node src/server.js
   Restart=always
   RestartSec=10
   Environment=NODE_ENV=production
   EnvironmentFile=/path/to/app/.env

   [Install]
   WantedBy=multi-user.target
   ```

3. **Enable and start**
   ```bash
   sudo systemctl enable user-stories-search
   sudo systemctl start user-stories-search
   ```

## Nginx Configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

    location /api/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://localhost:3000;
        # ... same proxy settings as above
    }
}
```

## Security Checklist

- [ ] Environment variables secured
- [ ] API keys rotated and stored securely
- [ ] Database access restricted
- [ ] SSL/TLS enabled
- [ ] Rate limiting configured
- [ ] Security headers enabled
- [ ] Logs monitored
- [ ] Regular updates scheduled

## Monitoring

1. **Application Logs**

   ```bash
   tail -f logs/production.log
   ```

2. **PM2 Monitoring**

   ```bash
   pm2 monit
   pm2 logs
   ```

3. **Health Checks**
   ```bash
   curl https://your-domain.com/api/health
   ```

## Backup Strategy

1. **Database Backup**

   ```bash
   mongodump --uri="mongodb+srv://..." --out=backup/$(date +%Y%m%d)
   ```

2. **Application Files**
   ```bash
   tar -czf app-backup-$(date +%Y%m%d).tar.gz --exclude=node_modules .
   ```

## Scaling Considerations

1. **Horizontal Scaling**

   - Load balancer (Nginx, HAProxy)
   - Multiple application instances
   - Database sharding

2. **Vertical Scaling**

   - Increase server resources
   - Optimize database queries
   - Cache frequently accessed data

3. **CDN Integration**
   - Static asset delivery
   - Geographic distribution
   - Reduced server load

## Troubleshooting

1. **Application Won't Start**

   - Check environment variables
   - Verify database connection
   - Review error logs

2. **Slow Performance**

   - Check database indexes
   - Monitor API rate limits
   - Review server resources

3. **API Errors**
   - Validate API keys
   - Check service health
   - Review request logs

## Maintenance

1. **Regular Updates**

   ```bash
   npm audit
   npm update
   npm run test
   ```

2. **Log Rotation**

   ```bash
   logrotate /etc/logrotate.d/user-stories-search
   ```

3. **Database Maintenance**
   - Regular backups
   - Index optimization
   - Connection pool monitoring
