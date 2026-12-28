const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST allowed" });
  }

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      type,
      videoId,
      userId,
    } = req.body || {};

    // Razorpay का signature जाँचो
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return res.status(400).json({ error: "Invalid signature" });
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    if (type === "subscription") {
      const expiresAt = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
      const { error } = await supabase.from("subscriptions").insert({
        user_id: userId,
        payment_id: razorpay_payment_id,
        expires_at: expiresAt.toISOString(),
      });
      if (error) throw error;
    } else {
      const { error } = await supabase.from("purchases").insert({
        user_id: userId,
        video_id: videoId,
        payment_id: razorpay_payment_id,
      });
      if (error) throw error;
    }

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message
