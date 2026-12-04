/* ============================================================
   High School 3 — إعدادات الموقع
   املأ SUPABASE_URL و SUPABASE_ANON_KEY لتشغيل الحسابات السحابية.
   لو الاتنين فاضيين، الموقع يشتغل في «الوضع التجريبي» (كل البيانات على الجهاز).
   ============================================================ */
window.HS3_CONFIG = {
  APP_NAME: "High School 3",
  SUPABASE_URL: "https://bwbwhhphdhupylewwfab.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_J-tx_lqc4-7cdJTCdGb23g_Q4J0XjeY",
  ADMIN_EMAILS: ["alsydymarbsam@gmail.com"],
  DAILY_CHALLENGE_SIZE: 10,
  DAILY_CHALLENGE_MINUTES: 5,
  AI_ENDPOINT: "https://bwbwhhphdhupylewwfab.supabase.co/functions/v1/ai-tutor"              // رابط Supabase Edge Function للمدرس الذكي (اختياري)
};
window.HS3_IS_CLOUD = !!(window.HS3_CONFIG.SUPABASE_URL && window.HS3_CONFIG.SUPABASE_ANON_KEY);
