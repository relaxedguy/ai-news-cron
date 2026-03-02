#!/usr/bin/env node
/**
 * AI News Digest Sender
 * 
 * Runs via Railway native cron daily at 11:30 AM EST.
 * Searches AI news sources and sends formatted digest to Telegram.
 * Exits cleanly when done.
 */

const https = require('https');
const http = require('http');

// Required environment variables:
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '8462563684';
const BRAVE_API_KEY = process.env.BRAVE_API_KEY;

if (!TELEGRAM_BOT_TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN not set');
  process.exit(1);
}

if (!BRAVE_API_KEY) {
  console.error('Error: BRAVE_API_KEY not set');
  process.exit(1);
}

// Search for AI news using Brave API
function searchNews(query) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.search.brave.com',
      path: `/res/v1/news/search?q=${encodeURIComponent(query)}&count=5&freshness=pd`,
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': BRAVE_API_KEY
      }
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ results: [] });
        }
      });
    });
    
    req.on('error', reject);
    req.end();
  });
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
    // Search multiple sources
    console.log('Searching AINews...');
    const aiNewsResults = await searchNews('site:latent.space AINews AI');
    
    console.log('Searching Import AI...');
    const importAIResults = await searchNews('site:importai.substack.com AI');
    
    console.log('Searching The Rundown...');
    const rundownResults = await searchNews('site:therundown.ai AI news');
    
    // Compile the digest (simplified version)
    const today = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    let message = `📰 AI News Digest - ${today}\n\n`;
    message += `*Quick Hits:*\n\n`;
    
    // Add top results
    if (aiNewsResults.results && aiNewsResults.results[0]) {
      const r = aiNewsResults.results[0];
      message += `- ${r.title}\n`;
    }
    
    if (importAIResults.results && importAIResults.results[0]) {
      const r = importAIResults.results[0];
      message += `- ${r.title}\n`;
    }
    
    if (rundownResults.results && rundownResults.results[0]) {
      const r = rundownResults.results[0];
      message += `- ${r.title}\n`;
    }
    
    message += `\n_Full digest compiled by Orby_`;
    
    console.log('Sending to Telegram...');
    await sendTelegramMessage(message);
    
    console.log('[' + new Date().toISOString() + '] Done! Exiting cleanly.');
    process.exit(0);
    
  } catch (err) {
    console.error('[' + new Date().toISOString() + '] Error:', err.message);
    
    // Send error notification
    await sendTelegramMessage('⚠️ AI News digest failed to compile this morning. Check logs.');
    
    process.exit(1);
  }
}

main();