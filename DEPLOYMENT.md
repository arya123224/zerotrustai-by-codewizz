# 🚀 Deployment Guide - Zero Trust AI

Complete deployment instructions for various platforms.

---

## 📋 Pre-Deployment Checklist

Before deploying, ensure:

- ✅ All dependencies installed (`npm install`)
- ✅ Build succeeds locally (`npm run build`)
- ✅ Environment variables configured (`.env.local`)
- ✅ No TypeScript errors (`npm run lint`)
- ✅ All tests passing (`npm test`)

---

## 🌐 Deployment Options

### 1. Vercel (Recommended for React/Vite apps)

**Automatic Deployment (via GitHub):**

1. Push code to GitHub
2. Visit [vercel.com](https://vercel.com)
3. Click "Import Project"
4. Select your GitHub repository
5. Configure settings:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
6. Add environment variables (if needed):
   - `GEMINI_API_KEY` (optional)
7. Click "Deploy"

**Manual Deployment (via CLI):**

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

**Configuration:** `vercel.json` is already configured.

---

### 2. Netlify

**Automatic Deployment (via GitHub):**

1. Push code to GitHub
2. Visit [netlify.com](https://netlify.com)
3. Click "New site from Git"
4. Connect to GitHub and select repository
5. Configure build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
6. Add environment variables (if needed)
7. Click "Deploy site"

**Manual Deployment (via CLI):**

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Deploy
netlify deploy --prod --dir=dist
```

**Configuration:** `netlify.toml` is already configured.

---

### 3. Docker Deployment

**Build and Run with Docker:**

```bash
# Build image
docker build -t zerotrustai:latest .

# Run container
docker run -d \
  -p 3000:3000 \
  --name zerotrustai \
  --restart unless-stopped \
  zerotrustai:latest
```

**Using Docker Compose:**

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

**Push to Docker Hub:**

```bash
# Tag image
docker tag zerotrustai:latest yourusername/zerotrustai:latest

# Push
docker push yourusername/zerotrustai:latest
```

---

### 4. AWS S3 + CloudFront

**Prerequisites:**
- AWS Account
- AWS CLI configured

**Deployment Steps:**

```bash
# Build the app
npm run build

# Create S3 bucket (one-time)
aws s3 mb s3://zerotrustai-app

# Configure bucket for static website hosting
aws s3 website s3://zerotrustai-app \
  --index-document index.html \
  --error-document index.html

# Upload build
aws s3 sync dist/ s3://zerotrustai-app --delete

# Make bucket public (adjust policy as needed)
aws s3api put-bucket-policy --bucket zerotrustai-app --policy file://bucket-policy.json
```

**bucket-policy.json:**
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "PublicReadGetObject",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::zerotrustai-app/*"
  }]
}
```

**Optional: CloudFront CDN:**
1. Create CloudFront distribution
2. Set origin to S3 bucket
3. Configure custom error pages (404 → /index.html)
4. Add custom domain (optional)

---

### 5. GitHub Pages

**Deployment Steps:**

1. Install gh-pages package:
   ```bash
   npm install -D gh-pages
   ```

2. Add to `package.json`:
   ```json
   {
     "homepage": "https://yourusername.github.io/zerotrustai-by-codewizz",
     "scripts": {
       "predeploy": "npm run build",
       "deploy": "gh-pages -d dist"
     }
   }
   ```

3. Update `vite.config.ts`:
   ```typescript
   export default defineConfig({
     base: '/zerotrustai-by-codewizz/',
     // ... rest of config
   });
   ```

4. Deploy:
   ```bash
   npm run deploy
   ```

---

### 6. Azure Static Web Apps

**Via Azure Portal:**

1. Create Static Web App resource
2. Connect to GitHub repository
3. Configure build:
   - App location: `/`
   - API location: (leave empty)
   - Output location: `dist`
4. Deploy

**Via CLI:**

```bash
# Install Azure CLI
npm install -g @azure/static-web-apps-cli

# Deploy
swa deploy ./dist \
  --deployment-token <your-token>
```

---

### 7. Google Firebase Hosting

**Deployment Steps:**

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize Firebase
firebase init hosting

# Configure:
# - Public directory: dist
# - Single-page app: Yes
# - GitHub deploys: Optional

# Build
npm run build

# Deploy
firebase deploy --only hosting
```

---

### 8. Cloudflare Pages

**Via Dashboard:**

1. Go to Cloudflare Dashboard → Pages
2. Connect to GitHub
3. Configure build:
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Deploy

**Via Wrangler CLI:**

```bash
# Install Wrangler
npm install -g wrangler

# Deploy
npx wrangler pages deploy dist
```

---

## 🔧 Environment Variables

For production deployments, configure these environment variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Optional | Google Gemini AI API key for enhanced features |
| `VITE_API_URL` | Optional | Backend API endpoint (if using separate backend) |
| `NODE_ENV` | Auto | Automatically set to `production` |

**How to add:**

- **Vercel/Netlify:** Add via dashboard → Settings → Environment Variables
- **Docker:** Use `-e` flag or docker-compose.yml
- **AWS/Azure:** Use their respective secrets management services

---

## 🔒 Security Best Practices

1. **Never commit `.env` files** - Use `.env.example` as template
2. **Use HTTPS** - Ensure SSL/TLS certificates are configured
3. **Enable CSP headers** - Configure Content Security Policy
4. **Regular updates** - Keep dependencies updated
5. **Monitor logs** - Set up error tracking (Sentry, LogRocket, etc.)

---

## 📊 Post-Deployment Verification

After deployment, verify:

```bash
# Check if site is accessible
curl -I https://your-domain.com

# Verify build artifacts
curl https://your-domain.com/assets/index-*.js

# Test responsive design
# Use browser dev tools or online tools
```

**Manual Testing:**
- ✅ All views load correctly
- ✅ Theme switching works
- ✅ Real-time updates function
- ✅ Responsive layout on mobile
- ✅ No console errors

---

## 🐛 Troubleshooting

### Build Fails

```bash
# Clear caches and rebuild
rm -rf node_modules dist
npm install
npm run build
```

### 404 on Refresh (SPA routing issue)

**Solution:** Configure server to redirect all routes to `index.html`
- Vercel/Netlify: Already configured via config files
- Nginx: Add `try_files $uri $uri/ /index.html;`
- Apache: Use `.htaccess` with RewriteRule

### Environment Variables Not Working

- Ensure variables start with `VITE_` prefix for client-side access
- Restart dev server after adding new variables
- Check platform-specific variable configuration

---

## 📈 Performance Optimization

**Post-deployment optimizations:**

1. **Enable Compression:** Gzip/Brotli on server
2. **CDN Configuration:** Use Cloudflare or similar
3. **Image Optimization:** Compress assets in `public/`
4. **Code Splitting:** Already enabled via Vite
5. **Lazy Loading:** Implement for heavy components

---

## 🔄 Continuous Deployment (CI/CD)

**GitHub Actions Example:**

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npm run build
      - run: npm run lint
      # Add deployment step for your platform
```

---

## 📞 Support

For deployment issues:

- 📧 Email: support@zerotrustai.dev
- 🐛 GitHub Issues: [Report Issue](https://github.com/arya123224/zerotrustai-by-codewizz/issues)
- 💬 Discussions: [Community Forum](https://github.com/arya123224/zerotrustai-by-codewizz/discussions)

---

**Last Updated:** 2024
**Maintained by:** CodeWizz Team
