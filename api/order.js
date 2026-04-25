export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "只允许 POST 请求"
    });
  }

  try {
    const {
      plan_name,
      price,
      account,
      contact_type,
      contact_value,
      note
    } = req.body || {};

    const allowedPlans = {
      "Plus 会员": 120,
      "Pro 会员": 900
    };

    if (!plan_name || !allowedPlans[plan_name]) {
      return res.status(400).json({
        success: false,
        error: "套餐不正确"
      });
    }

    if (Number(price) !== allowedPlans[plan_name]) {
      return res.status(400).json({
        success: false,
        error: "金额不正确"
      });
    }

    if (!account || String(account).trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: "请填写正确的充值账号"
      });
    }

    if (!contact_value || String(contact_value).trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: "请填写 QQ 或微信联系方式"
      });
    }

    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.socket?.remoteAddress ||
      "";

    const userAgent = req.headers["user-agent"] || "";

    const response = await fetch(
      `${process.env.SUPABASE_URL}/rest/v1/orders`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          Prefer: "return=representation"
        },
        body: JSON.stringify({
          plan_name,
          price: Number(price),
          account: String(account).trim(),
          contact_type: contact_type || "QQ/微信",
          contact_value: String(contact_value).trim(),
          note: note ? String(note).trim() : "",
          status: "pending",
          user_agent: userAgent,
          ip_address: ip
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({
        success: false,
        error: "数据库写入失败",
        detail: data
      });
    }

    return res.status(200).json({
      success: true,
      order_id: data[0].id
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: "服务器错误",
      detail: error.message
    });
  }
}
