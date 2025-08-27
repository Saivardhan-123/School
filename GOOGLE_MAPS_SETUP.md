# Google Maps API Setup Guide

## 🗝️ Getting Your Google Maps API Key

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/

2. **Create or Select a Project**
   - Click "Select a project" → "New Project"
   - Name your project (e.g., "School Management System")

3. **Enable Google Maps JavaScript API**
   - Go to "APIs & Services" → "Library"
   - Search for "Maps JavaScript API"
   - Click "Enable"

4. **Create API Key**
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "API Key"
   - Copy your API key

5. **Secure Your API Key (Recommended)**
   - Click on your API key to edit
   - Under "Application restrictions", select "HTTP referrers"
   - Add your domain (e.g., `localhost:3001/*` for local development)

## 🔧 Configuration

1. **Update your `.env` file:**
   ```
   GOOGLE_MAPS_API_KEY=your_actual_api_key_here
   ```

2. **Restart your server:**
   ```bash
   npm start
   ```

## 🌍 Features Available

- **Realistic satellite and street view maps**
- **Accurate location markers**
- **Professional map styling**
- **Better performance and reliability**
- **Street view integration (future enhancement)**

## 💰 Pricing

- Google Maps offers $200 free credit monthly
- Covers ~28,000 map loads per month
- Perfect for development and small applications

## 🔒 Security Notes

- Never commit your API key to version control
- Use HTTP referrer restrictions
- Monitor usage in Google Cloud Console
- Consider using environment-specific keys for production
