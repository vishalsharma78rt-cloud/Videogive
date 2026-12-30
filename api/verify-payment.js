// api/verify-payment.js
// पेमेंट सही है या नहीं जाँचता है और Supabase में सब्सक्रिप्शन या खरीद सेव करता है

import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!keySecret || !supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server variables missing' });
  }

  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    type,
    videoId,
    userId
  } = req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !userId) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  // सिग्नेचर जाँच
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');

  if (expected !== razorpay_signature) {
    return res.status(400).json({ error: 'Invalid signature' });
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    if (type === 'subscription') {
      const expires = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await supabase.from('subscriptions').insert({
        user_id: userId,
        payment_id: razorpay_payment_id,
        expires_at: expires
      });
      if (error) throw error;
    } else if (type === 'video') {
      const { error } = await supabase.from('purchases').insert({
        user_id: userId,
        video_id: videoId,
        payment_id: razorpay_payment_id
      });
      if (error) throw error;
    } else {
      return res.status(400).json({ error: 'Bad type' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Save failed' });
  }
}
