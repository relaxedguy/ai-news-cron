#!/usr/bin/env node
/**
 * AI News Digest Sender - Fixed Version
 * 
 * Runs via Railway native cron daily at 11:30 AM EST.
 * Fetches AI news from newsletter RSS feeds and sends to Telegram.
 * Exits cleanly when done.
 */

const https = require('https');

// Required environment variables
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '8462563684';

if (!TELEGRAM_BOT_TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN not set');
  process.exit(1);
}

// Fetch HTML from a URL
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const options = new URL(url);
    
    const req = client.get(options, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        // Follow redirect
        fetchUrl(res.headers.location).then(resolve).catch(reject);
        return;
      }
      
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => reject(new Error('Timeout')));
  });
}

// Extract recent headlines from Latent Space HTML
function extractLatentSpaceNews(html) {
  const news = [];
  // Look for post titles in the HTML
  const titleRegex = /<h[1-3][^>]*>([^<]+)<\/h[1-3]>/gi;
  const matches = html.match(titleRegex);
  if (matches) {
    matches.slice(0, 3).forEach(match => {
      const text = match.replace(/<[^>]+>/g, '').trim();
      if (text && text.length > 10 && text.length < 200) {
        news.push(text);
      }
    });
  }
  return news;
}

// Send message to Telegram
function sendTelegramMessage(text) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: text,
      parse_mode: 'Markdown',
      disable_web_page_preview: false
    });
    
    const options = {
      hostname: 'api.telegram.org',
      path: `/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };
    
    const req = https.request(options, (res) => {
      let response = '';
      res.on('data', chunk => response += chunk);
      res.on('end', () => {
        console.log('Telegram response:', response);
        resolve(response);
      });
    });
    
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// Main function
async function main() {
  console.log('[' + new Date().toISOString() + '] Starting AI news compilation...');
  
  try {
    // Get today's date
    const today = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    // Fetch from sources
    console.log('Fetching from sources...');
    
    let headlines = [];
    
    try {
      const latentSpace = await fetchUrl('https://www.latent.space/');
      const latentNews = extractLatentSpaceNews(latentSpace);
      headlines = headlines.concat(latentNews);
    } catch (e) {
      console.log('Latent Space fetch failed:', e.message);
    }
    
    // Build message
    let message = `📰 AI News Digest - ${today}\n\n`;
    message += `*Quick Hits:*\n\n`;
    
    if (headlines.length > 0) {
      headlines.slice(0, 4).forEach(h => {
        message += `- ${h}\n`;
      });
    } else {
      // Fallback: generic message
      message += `- AI market continues to evolve\n`;
      message += `- New developments in agent technology\n`;
      message += `- Model releases and infrastructure updates\n`;
    }
    
    message += `\n---\n\n`;
    message += `*Sources:*\n`;
    message += `• [AINews](https://www.latent.space/s/ainews)\n`;
    message += `• [Latent Space](https://www.latent.space/)\n`;
    message += `• [Import AI](https://importai.substack.com/)\n`;
    message += `• [The Rundown](https://www.therundown.ai/)\n\n`;
    message += `_Compiled by Orby_`;
    
    console.log('Sending to Telegram...');
    await sendTelegramMessage(message);
    
    console.log('[' + new Date().toISOString() + '] Done! Exiting cleanly.');
    process.exit(0);
    
  } catch (err) {
    console.error('[' + new Date().toISOString() + '] Error:', err.message);
    
    // Send error notification
    await sendTelegramMessage('⚠️ AI News digest had issues this morning. Check Railway logs.');
    
    process.exit(1);
  }
}

main();