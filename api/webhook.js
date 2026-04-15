// TradingView Webhook Receiver
// Saves alerts to Supabase for the local dashboard to read

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Parse TradingView alert message
function parseAlert(message) {
  // Expected format: "AAPL FAKEOUT BUY @ 180.50" or "AAPL BUY Signal (ORB) @ 180.50"
  const patterns = [
    // FAKEOUT BUY/SELL @ price
    /(\w+)\s+FAKEOUT\s+(BUY|SELL)\s+@\s+([\d.]+)/i,
    // EXIT BUY/SELL @ price
    /(\w+)\s+EXIT\s+(BUY|SELL).*@\s+([\d.]+)/i,
    // BUY/SELL Signal (ORB) @ price
    /(\w+)\s+(BUY|SELL)\s+Signal.*@\s+([\d.]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return {
        symbol: match[1].toUpperCase(),
        action: match[2].toUpperCase(),
        price: parseFloat(match[3]),
        signal_type: message.includes('FAKEOUT') ? 'FAKEOUT' : 
                     message.includes('EXIT') ? 'EXIT' : 'ORB'
      };
    }
  }
  
  // Fallback: try to extract any symbol and price
  const symbolMatch = message.match(/\b([A-Z]{1,5})\b/);
  const priceMatch = message.match(/@\s*([\d.]+)/);
  const actionMatch = message.match(/\b(BUY|SELL)\b/i);
  
  if (symbolMatch && priceMatch) {
    return {
      symbol: symbolMatch[1].toUpperCase(),
      action: actionMatch ? actionMatch[1].toUpperCase() : 'UNKNOWN',
      price: parseFloat(priceMatch[1]),
      signal_type: 'UNKNOWN'
    };
  }
  
  throw new Error('Could not parse alert message');
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Missing message field' });
    }

    // Parse the alert
    const parsed = parseAlert(message);
    
    // Insert into Supabase
    const { data, error } = await supabase
      .from('trading_signals')
      .insert([{
        symbol: parsed.symbol,
        signal_type: parsed.signal_type,
        action: parsed.action,
        price: parsed.price,
        raw_message: message,
        status: 'pending',
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      throw error;
    }

    return res.status(200).json({
      success: true,
      signal_id: data.id,
      symbol: parsed.symbol,
      signal_type: parsed.signal_type,
      action: parsed.action,
      price: parsed.price,
      status: 'pending'
    });

  } catch (error) {
    console.error('Webhook error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}