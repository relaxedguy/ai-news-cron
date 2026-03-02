#!/usr/bin/env node
/**
 * OpenClaw AI News Cron Trigger
 * 
 * This script calls the OpenClaw gateway to trigger the AI news digest.
 * Runs via Railway native cron, then exits cleanly.
 */

const https = require('https');
const http = require('http');

// Configuration from environment variables
const GATEWAY_URL = process.env.OPENCLAW_GATEWAY_URL || 'ws://127.0.0.1:18789';
const AUTH_TOKEN = process.env.OPENCLAW_AUTH_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '8462563684';

// Convert ws:// or wss:// to http:// or https:// for HTTP API calls
function getHttpUrl(url) {
  return url.replace(/^wss?:\/\//, 'http://');
}

async function triggerNewsDigest() {
  console.log('[' + new Date().toISOString() + '] Triggering AI news digest...');
  
  // For now, we'll use a simple HTTP approach
  // The OpenClaw gateway needs to expose an HTTP endpoint for triggering cron jobs
  // Alternative: Use Telegram bot API directly to send a message that triggers Orby
  
  const options = {
    hostname: 'api.telegram.org',
    path: `/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  const message = {
    chat_id: TELEGRAM_CHAT_ID,
    text: '/cron ai-news-digest'
  };
  
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('Response:', data);
        resolve(data);
      });
    });
    
    req.on('error', (err) => {
      console.error('Error:', err);
      reject(err);
    });
    
    req.write(JSON.stringify(message));
    req.end();
  });
}

// Alternative: Direct WebSocket connection to gateway
async function triggerViaWebSocket() {
  console.log('[' + new Date().toISOString() + '] Connecting to OpenClaw gateway...');
  
  // This would use a WebSocket client to connect and send a trigger message
  // For simplicity, we're using the Telegram approach above
  
  console.log('Trigger method: Telegram bot command');
}

// Main execution
(async () => {
  try {
    await triggerNewsDigest();
    console.log('[' + new Date().toISOString() + '] Trigger sent successfully. Exiting...');
    process.exit(0);
  } catch (err) {
    console.error('[' + new Date().toISOString() + '] Failed:', err.message);
    process.exit(1);
  }
})();