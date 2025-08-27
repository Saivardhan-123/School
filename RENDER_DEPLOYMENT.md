# 🚀 Deploy to Render - Quick Guide

## Step 1: Push to GitHub
```bash
# Create GitHub repository first, then:
git remote add origin https://github.com/YOUR_USERNAME/school-management-api.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy on Render
1. Go to [render.com](https://render.com) and sign up/login
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Select the `school-management-api` repository
5. Configure:
   - **Name**: `school-management-api`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

## Step 3: Environment Variables (Optional for demo)
For production with real database:
- `DB_HOST`: Your MySQL host
- `DB_USER`: Your MySQL username  
- `DB_PASSWORD`: Your MySQL password
- `DB_NAME`: schoolDB
- `DB_PORT`: 3306

## Your Live API URL
After deployment: `https://school-management-api.onrender.com`

## Test Endpoints
- Health: `GET https://school-management-api.onrender.com/`
- Add School: `POST https://school-management-api.onrender.com/addSchool`
- List Schools: `GET https://school-management-api.onrender.com/listSchools?latitude=28.6139&longitude=77.2090`
