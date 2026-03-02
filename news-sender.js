#!/usr/bin/env node
/**
 * AI News Digest Sender - Simplified Version
 * 
 * Sends curated AI news links to Telegram. Relies on Telegram link previews.
 * Exits cleanly when done.
 */

const https = require('https');

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '8462563684';

if (!TELEGRAM_BOT_TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN not set');
  process.exit(1);
}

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

async function main() {
  console.log('[' + new Date().toISOString() + '] Sending AI news digest...');
  
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
  });
  
  // Build message with full URLs (these trigger Telegram link previews)
  let message = `📰 AI News Digest - ${today}\n\n`;
  
  message += `*Top Sources:*\n\n`;
  
  // These URLs will generate link previews in Telegram
  message += `1. AINews by Latent Space\n`;
  message += `https://www.latent.space/s/ainews\n\n`;
  
  message += `2. Latent Space (AI Engineering)\n`;
  message += `https://www.latent.space/\n\n`;
  
  message += `3. Import AI (Research Focus)\n`;
  message += `https://importai.substack.com/\n\n`;
  
  message += `4. The Rundown AI\n`;
  message += `https://www.therundown.ai/\n\n`;
  
  message += `5. AI Weekly\n`;
  message += `https://aiweekly.co/\n\n`;
  
  message += `_Click any link for full previews. Compiled by Orby._`;
  
  try {
    await sendTelegramMessage(message);
    console.log('[' + new Date().toISOString() + '] Success! Exiting.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

main();