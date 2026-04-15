# Crabel Webhook Receiver (Vercel + Supabase)

استقبال إشارات TradingView على رابط دائم مجاني.

## الإعداد

### 1. إنشاء مشروع Supabase
1. روح https://supabase.com وسوي حساب
2. أنشئ مشروع جديد
3. اذهب إلى SQL Editor ونفذ:

```sql
CREATE TABLE trading_signals (
  id SERIAL PRIMARY KEY,
  symbol TEXT NOT NULL,
  signal_type TEXT,
  action TEXT,
  price DECIMAL,
  raw_message TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable realtime
ALTER TABLE trading_signals REPLICA IDENTITY FULL;
```

4. اذهب إلى Project Settings → API:
   - انسخ `URL` (مثل: https://xxxx.supabase.co)
   - انسخ `service_role key` (secret)

### 2. رفع الكود على GitHub
```bash
cd vercel-webhook
git init
git add .
git commit -m "Initial webhook receiver"
# أنشئ repo على GitHub وادفع
```

### 3. نشر على Vercel
1. روح https://vercel.com وسوي حساب
2. أنشئ مشروع جديد من GitHub
3. اضبط Environment Variables:
   - `SUPABASE_URL` = URL من Supabase
   - `SUPABASE_SERVICE_KEY` = service_role key
4. انقر Deploy

### 4. اختبار
```bash
curl -X POST https://your-app.vercel.app/api/webhook \
  -H "Content-Type: application/json" \
  -d '{"message": "AAPL FAKEOUT BUY @ 180.50"}'
```

### 5. ضبط TradingView
في إعدادات التنبيه:
- URL: `https://your-app.vercel.app/api/webhook`
- Method: POST
- Message: الرسالة اللي تبيها (مثلاً: `{{ticker}} FAKEOUT BUY @ {{close}}`)

---

## ربط الداشبورد المحلي

بعد ما الـ webhook يشتغل، نعدل الـ backend المحلي يقرأ من Supabase بدل SQLite.