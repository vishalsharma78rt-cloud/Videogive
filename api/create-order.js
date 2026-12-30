// api/create-order.js
// Razorpay में ऑर्डर बनाता है: 149 रुपये सब्सक्रिप्शन या 5 रुपये एक वीडियो

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(500).json({ error: 'Razorpay keys missing' });
  }

  const { type, videoId } = req.body || {};

  let amountRupees;
  if (type === 'subscription') {
    amountRupees = 149;
  } else if (type === 'video') {
    amountRupees = 5;
  } else {
    return res.status(400).json({ error: 'type must be subscription or video' });
  }

  const auth = Buffer.from(keyId + ':' + keySecret).toString('base64');

  try {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Basic ' + auth
      },
      body: JSON.stringify({
        amount: amountRupees * 100,
        currency: 'INR',
        receipt: 'rcpt_' + Date.now(),
        notes: { type: type, videoId: videoId || '' }
      })
    });

    const order = await response.json();

    if (!response.ok) {
      return res.status(500).json({ error: 'Order create failed', details: order });
    }

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: keyId
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error' });
  }
}
