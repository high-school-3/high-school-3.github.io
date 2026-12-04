/* ============================================================
   High School 3 — إعدادات الموقع
   املأ SUPABASE_URL و SUPABASE_ANON_KEY لتشغيل الحسابات السحابية.
   لو الاتنين فاضيين، الموقع يشتغل في «الوضع التجريبي» (كل البيانات على الجهاز).
   ============================================================ */
window.HS3_CONFIG = {
  APP_NAME: "High School 3",
  SUPABASE_URL: "",            // مثال: https://xxxxxxxxxxxx.supabase.co
  SUPABASE_ANON_KEY: "",       // مفتاح anon public من Supabase
  ADMIN_EMAILS: ["alsydymarbsam@gmail.com"],
  DAILY_CHALLENGE_SIZE: 10,
  DAILY_CHALLENGE_MINUTES: 5,
  AI_ENDPOINT: ""              // رابط Supabase Edge Function للمدرس الذكي (اختياري)
};
window.HS3_IS_CLOUD = !!(window.HS3_CONFIG.SUPABASE_URL && window.HS3_CONFIG.SUPABASE_ANON_KEY);
