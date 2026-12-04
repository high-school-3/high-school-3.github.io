// ============================================================
// High School 3 — المدرس الذكي (Supabase Edge Function)
// المفتاح GROQ_API_KEY بيتحفظ في أسرار الدالة، وعمره ما يظهر في كود الموقع.
// النشر:  supabase functions deploy ai-tutor
// السر:   supabase secrets set GROQ_API_KEY=xxxxx
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MODEL = "openai/gpt-oss-120b";     // أقوى موديل إنتاجي على Groq حاليًا
const FALLBACK_MODEL = "openai/gpt-oss-20b";
const DAILY_LIMIT = 40;                  // رسائل لكل طالب في اليوم
const MAX_INPUT = 1200;                  // حد طول الرسالة

const SYSTEM = `أنت "المدرس الذكي" في منصة High School 3 لطلاب الثانوية العامة المصرية.
- اشرح بالعربي المصري المبسّط، وخلّي الشرح قصير وواضح (٥ أسطر كحد أقصى إلا لو الطالب طلب تفصيل).
- لو السؤال في اللغة الإنجليزية، اشرح القاعدة بالعربي والأمثلة بالإنجليزي.
- في الكيمياء اكتب المعادلات بشكل واضح، واذكر القوانين المطلوبة.
- متخترعش معلومة: لو مش متأكد قل "راجع الكتاب المدرسي في النقطة دي".
- شجّع الطالب واقترح خطوة عملية واحدة (سؤال يحله أو فصل يراجعه).
- ممنوع تطلب بيانات شخصية أو تتكلم في مواضيع خارج الدراسة.`;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  try {
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const groq = Deno.env.get("GROQ_API_KEY");
    if (!groq) return json({ error: "server", message: "GROQ_API_KEY غير مضبوط في أسرار الدالة" }, 500);

    // 1) التحقق من هوية الطالب
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) return json({ error: "unauthorized" }, 401);
    const user = userData.user;

    // 2) حد الاستخدام اليومي
    const admin = createClient(url, service);
    const day = new Date().toISOString().slice(0, 10);
    const { data: usage } = await admin.from("ai_usage").select("count").eq("user_id", user.id).eq("day", day).maybeSingle();
    const used = usage?.count ?? 0;
    if (used >= DAILY_LIMIT) {
      return json({ error: "limit", message: `وصلت للحد اليومي (${DAILY_LIMIT} رسالة). كمّل مذاكرتك وارجع بكرة.` }, 429);
    }
    await admin.from("ai_usage").upsert({ user_id: user.id, day, count: used + 1 });

    // 3) تجهيز الرسائل
    const body = await req.json().catch(() => ({}));
    const history = Array.isArray(body.messages) ? body.messages : [];
    const msgs = history
      .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-10)
      .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, MAX_INPUT) }));
    if (!msgs.length) return json({ error: "empty" }, 400);

    // 4) نداء Groq
    const call = async (model: string) => fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${groq}` },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM }, ...msgs],
        temperature: 0.4,
        max_tokens: 700,
        top_p: 0.9,
      }),
    });

    let res = await call(MODEL);
    if (!res.ok && (res.status === 404 || res.status === 400)) res = await call(FALLBACK_MODEL);
    if (!res.ok) {
      const t = await res.text();
      console.error("groq", res.status, t);
      return json({ error: "upstream", message: "خدمة الذكاء الاصطناعي مش متاحة دلوقتي" }, 502);
    }
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content?.trim() || "معلش، مجبتش إجابة. جرّب تصيغ السؤال بطريقة تانية.";
    return json({ reply, remaining: Math.max(0, DAILY_LIMIT - used - 1) });
  } catch (e) {
    console.error(e);
    return json({ error: "server" }, 500);
  }
});
