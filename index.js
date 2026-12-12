"use strict";

const line = require("@line/bot-sdk");
const express = require("express");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { handleQuiz } = require("./quiz");

// 從雲端環境變數讀取 LINE 金鑰與公開網址
const config = {
  channelSecret: process.env.LINE_CHANNEL_SECRET || "",
};

const CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN || "";

// create LINE SDK client
const client = line.LineBotClient.fromChannelAccessToken({
  channelAccessToken: CHANNEL_ACCESS_TOKEN,
});

// create Express app
const app = express();

// 雲端正式網址（例如 https://guo-xu-bot.onrender.com），本機未設定時才退回空字串
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/+$/, "");

// 鍋序 foodpanda 店家連結（加上 ?openExternalBrowser=1 以外部瀏覽器開啟）
const FOODPANDA_STORE_URL = "https://www.foodpanda.com.tw/restaurant/jwtu/guo-xu?openExternalBrowser=1";

// 共用的「功能＋常見問題」Quick Reply 選單（已包含聖誕心理測驗）
const FUNCTION_QUICK_REPLY = {
  items: [
    {
      type: "action",
      action: {
        type: "message",
        label: "🍲 鍋物推薦",
        text: "鍋物推薦",
      },
    },
    {
      type: "action",
      action: {
        type: "message",
        label: "🍨 自助吧導覽",
        text: "自助吧",
      },
    },
    {
      type: "action",
      action: {
        type: "message",
        label: "🎄 聖誕心理測驗",
        text: "心理測驗",
      },
    },
    {
      type: "action",
      action: {
        type: "message",
        label: "📍 店面位置",
        text: "店面位置",
      },
    },
    {
      type: "action",
      action: {
        type: "message",
        label: "🕒 營業時間",
        text: "營業時間",
      },
    },
    {
      type: "action",
      action: {
        type: "message",
        label: "📌 內用與共鍋須知",
        text: "內用與共鍋須知",
      },
    },
  ],
};

// 鍋序鍋物資料庫（使用 foodpanda 線上圖片）
const HOTPOT_MENU = [
  // ================= 經典鍋物 =================
  {
    id: "original",
    name: "原味鍋",
    category: "classic",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961655.jpg?width=1200",
    description: "湯頭鮮甜清爽，大眾首選經典原味湯底，可依喜好搭配肉品與主食。",
  },
  {
    id: "shacha",
    name: "沙茶鍋",
    category: "classic",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961656.jpg?width=1200",
    description: "香醇濃郁沙茶湯底搭配精選肉片與豐富配料，鹹香夠味、暖胃下飯。",
  },
  {
    id: "spicy",
    name: "麻辣鍋",
    category: "classic",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961657.jpg?width=1200",
    description: "香麻帶勁經典麻辣湯頭，辣而不燥、層次豐富，嗜辣饕客必點。",
  },

  // ================= 特色鍋物 =================
  {
    id: "shacha_stinky",
    name: "沙茶臭臭鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961660.jpg?width=1200",
    description: "濃郁沙茶高湯結合入味臭豆腐與精選配料，台式經典風味十足。",
  },
  {
    id: "spicy_stinky",
    name: "麻辣臭臭鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961661.jpg?width=1200",
    description: "香麻辣湯底搭配吸飽湯汁的臭豆腐與肉片，重口味人氣首選。",
  },
  {
    id: "kimchi",
    name: "韓式泡菜鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961662.jpg?width=1200",
    description: "酸辣開胃韓式泡菜熬煮湯頭，清爽解膩又帶微辣感，四季皆宜。",
  },
  {
    id: "herbal",
    name: "養身藥膳鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961663.jpg?width=1200",
    description: "溫潤甘醇藥膳清香湯底，滋補暖身、順口回甘，適合喜歡溫和風味的客人。",
  },
  {
    id: "milk",
    name: "香醇牛奶鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961666.jpg?width=1200",
    description: "香濃滑順牛奶湯頭，入口奶香溫潤不膩口，深受學生與女性顧客喜愛。",
  },
  {
    id: "tomato",
    name: "田園番茄鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961664.jpg?width=1200",
    description: "新鮮番茄熬煮酸甜湯底，果香自然清爽開胃，搭配時蔬與肉品都對味。",
  },
  {
    id: "pumpkin",
    name: "黃金南瓜鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961665.jpg?width=1200",
    description: "金黃濃郁南瓜湯底，散發自然清甜香氣，口感綿密順口。",
  },
  {
    id: "cheese_milk",
    name: "起司牛奶鍋",
    category: "special",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961667.jpg?width=1200",
    description: "香醇牛奶高湯加上濃郁起司片，雙重奶香層次更濃厚，人氣特色鍋物。",
  },

  // ================= 素食鍋物 =================
  {
    id: "vegan_veg",
    name: "素食蔬菜鍋",
    category: "vegan",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961668.jpg?width=1200",
    description: "嚴選新鮮時蔬與素食高湯熬煮，湯頭清甜爽口，素食者安心首選。",
  },
  {
    id: "vegan_tomato",
    name: "田園番茄鍋(素)",
    category: "vegan",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961664.jpg?width=1200",
    description: "酸甜濃郁番茄蔬食湯底搭配豐富鮮蔬，清爽開胃的素食風味鍋。",
  },
  {
    id: "vegan_herbal",
    name: "養身藥膳鍋(素)",
    category: "vegan",
    imageUrl: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961663.jpg?width=1200",
    description: "溫潤甘醇藥膳蔬食湯頭搭配新鮮時蔬，暖胃滋補的素食好選擇。",
  },
];

// 依分類動態組裝 Carousel 卡片與價格差異提示（附上返回功能選單按鈕）
function buildHotpotReply(categoryKey, altText) {
  const matchedItems = HOTPOT_MENU.filter(
    (item) => item.category === categoryKey
  ).slice(0, 10);

  const columns = matchedItems.map((item) => ({
    thumbnailImageUrl: item.imageUrl,
    title: item.name,
    text: item.description,
    actions: [
      {
        type: "uri",
        label: "前往 foodpanda 外送",
        uri: FOODPANDA_STORE_URL,
      },
    ],
  }));

  return [
    {
      type: "template",
      altText,
      template: {
        type: "carousel",
        columns,
      },
    },
    {
      type: "text",
      text: "💡 溫馨提醒：外送平台售價與優惠活動可能與店內點餐略有不同，實際金額請以 foodpanda 頁面為準。\n\n👇 可點選下方按鈕切換分類或返回功能總覽：",
      quickReply: {
        items: [
          {
            type: "action",
            action: { type: "message", label: "經典鍋物", text: "推薦：經典鍋物" },
          },
          {
            type: "action",
            action: { type: "message", label: "特色鍋物", text: "推薦：特色鍋物" },
          },
          {
            type: "action",
            action: { type: "message", label: "素食鍋物", text: "推薦：素食鍋物" },
          },
          {
            type: "action",
            action: { type: "message", label: "🔙 功能總覽", text: "功能" },
          },
        ],
      },
    },
  ];
}

// 開放靜態資料夾與 Imagemap 尺寸路由（放在 /callback 路由之前）
app.use(express.static("public"));

// LINE Imagemap 會向 ${baseUrl}/${width} 請求圖片（改用 buffet_v2 繞過舊圖快取）
app.get("/images/buffet_v2/:size", (req, res) => {
  const buffetDir = path.join(__dirname, "public", "images", "buffet");
  const candidates = [
    path.join(buffetDir, req.params.size),
    path.join(buffetDir, `${req.params.size}.png`),
    path.join(buffetDir, "1040.png"),
    path.join(buffetDir, "1040.jpg"),
  ];

  const foundFile = candidates.find((filePath) => fs.existsSync(filePath));
  if (!foundFile) {
    return res
      .status(404)
      .send("找不到自助吧圖片，請確認 public/images/buffet/1040.png 是否存在");
  }

  res.type(foundFile.endsWith(".jpg") ? "image/jpeg" : "image/png");
  return res.sendFile(foundFile);
});

// register a webhook handler with middleware
app.post("/callback", line.middleware(config), (req, res) => {
  Promise.all(req.body.events.map(handleEvent))
    .then((result) => res.json(result))
    .catch((err) => {
      console.error(err);
      res.status(500).end();
    });
});

// event handler
function handleEvent(event) {
  // 新好友加入時，自動跳出歡迎詞與「功能＋常見問題」按鈕
  if (event.type === "follow") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "歡迎光臨鍋序！🍲\n想看鍋物推薦、自助吧導覽、玩聖誕心理測驗或查詢門市資訊，直接點選下方按鈕就可以囉：",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  if (event.type !== "message" || event.message.type !== "text") {
    return Promise.resolve(null);
  }

  const msg = event.message.text.trim();
  console.log("收到訊息:", msg);

  // 交給 LINE 官方帳號後台關鍵字回覆處理的項目，程式端直接略過避免重複回覆
  if (msg === "暢銷鍋品介紹" || msg === "我想知道你們的菜單") {
    return Promise.resolve(null);
  }

  // 0. 聖誕戀愛盲猜心理測驗（優先攔截進行中的測驗或觸發關鍵字）
  const quizReply = handleQuiz(event.source.userId, msg);
  if (quizReply) {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [quizReply],
    });
  }

  // 1. 功能＋常見問題總覽（輸入「功能」、「常見問題」等關鍵字觸發）
  if (
    msg === "常見問題" ||
    msg === "功能" ||
    msg === "功能/常見問題" ||
    msg === "功能與常見問題" ||
    msg === "功能＋常見問題" ||
    msg === "功能／常見問題"
  ) {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "歡迎光臨鍋序！請點選下方按鈕使用功能或查詢常見問題：",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  // 2. 自助吧 Imagemap（只要訊息包含「自助吧」就觸發，排除各分區回覆）
  if (msg.includes("自助吧") && !msg.startsWith("自助吧：")) {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "imagemap",
          baseUrl: `${PUBLIC_URL}/images/buffet_v2`,
          altText: "鍋序自助吧導覽（請點擊圖片各區塊查看詳情）",
          baseSize: {
            width: 1040,
            height: 1040,
          },
          actions: [
            {
              type: "message",
              text: "自助吧：飯&副食區",
              area: { x: 0, y: 0, width: 520, height: 520 },
            },
            {
              type: "message",
              text: "自助吧：特調醬料區",
              area: { x: 520, y: 0, width: 520, height: 520 },
            },
            {
              type: "message",
              text: "自助吧：無限暢飲區",
              area: { x: 0, y: 520, width: 520, height: 520 },
            },
            {
              type: "message",
              text: "自助吧：飯後甜點區",
              area: { x: 520, y: 520, width: 520, height: 520 },
            },
          ],
        },
      ],
    });
  }

  if (msg === "自助吧：飯&副食區" || msg === "自助吧：白飯區") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "🍚【飯＆副食區】✨\n\n🥄內用白飯免費無限續碗！\n 旁邊還備有香濃滷汁可以自由淋飯～\n\n🍜 想換換口味也有科學麵、意麵、冬粉通通無限享用，保證讓你吃飽又滿足！😋",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  if (msg === "自助吧：特調醬料區" || msg === "自助吧：醬料區") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "🥣【特調醬料區】🌶️\n\n🧄 備齊醬油、沙茶、蔥花、蒜泥、豆瓣醬、醋與手作辣椒，隨心調出專屬風味！\n\n💡 黃金醬料底公式：\n🥄 沙茶醬 2 匙 ＋ 醬油 1 匙 ＋ 蒜末 1 匙 ＋ 蔥花適量，鹹香濃郁超百搭！🔥",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  if (msg === "自助吧：無限暢飲區" || msg === "自助吧：飲料區") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "🥤【無限暢飲區】🧊\n\n🍹 除了多款人氣飲料機飲品外，還提供清爽解膩的青茶🍵與香醇黑咖啡☕無限暢飲！\n🔥 吃熱呼呼的火鍋配上一杯冰涼飲品最過癮！🥳",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  if (msg === "自助吧：飯後甜點區" || msg === "自助吧：冰淇淋區") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "🍨【飯後甜點區】🍮\n\n🎉 飯後點心時間到！\n\n🍦 提供經典小美冰淇淋、🍪 香脆餅乾、🍮 原味及抹茶布丁與 🍉 新鮮水果。\n💛 快留點胃給甜點做完美收尾吧！\n\n📌（實際口味與品項以現場店家準備為準！）",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  // 3. Location Message（店面位置）
  if (msg === "店面位置") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "location",
          title: "鍋序",
          address: "621嘉義縣民雄鄉三興村神農路186巷2-7號",
          latitude: 23.55737003416,
          longitude: 120.47200253641779,
        },
      ],
    });
  }

  // 4. Buttons Template：引導選擇「經典鍋物 / 特色鍋物 / 素食鍋物」（實體卡片按鈕，不會消失）
  if (msg === "鍋物推薦" || msg === "推薦鍋物") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "template",
          altText: "請問想看哪一類的鍋物推薦呢？",
          template: {
            type: "buttons",
            title: "🍲 鍋序鍋物推薦",
            text: "請問想看哪一類的鍋物推薦呢？請點選下方分類：",
            actions: [
              {
                type: "message",
                label: "經典鍋物",
                text: "推薦：經典鍋物",
              },
              {
                type: "message",
                label: "特色鍋物",
                text: "推薦：特色鍋物",
              },
              {
                type: "message",
                label: "素食鍋物",
                text: "推薦：素食鍋物",
              },
            ],
          },
        },
      ],
    });
  }

  // 5. Template Message - Carousel（依三大分類回傳對應鍋物卡片）
  if (msg === "推薦：經典鍋物") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: buildHotpotReply("classic", "鍋序經典鍋物推薦"),
    });
  }

  if (msg === "推薦：特色鍋物") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: buildHotpotReply("special", "鍋序特色鍋物推薦"),
    });
  }

  if (msg === "推薦：素食鍋物") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: buildHotpotReply("vegan", "鍋序素食鍋物推薦"),
    });
  }

  // 6. 營業時間與內用須知
  if (msg === "營業時間") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "鍋序營業時間為每日 11:00 - 14:00、17:00 - 21:00，歡迎來店內用或外帶！",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  if (msg === "內用與共鍋須知") {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: "text",
          text: "內用每人低消一鍋（$170 起），白飯、飲料、甜點自助吧無限享用；若有共鍋需求可依現場公告加點單點品項。",
          quickReply: FUNCTION_QUICK_REPLY,
        },
      ],
    });
  }

  // 7. 方式一：未知文字訊息兜底回覆（客人自己打字問其他問題時，禮貌回覆並附上功能按鈕）
  return client.replyMessage({
    replyToken: event.replyToken,
    messages: [
      {
        type: "text",
        text: "您好，感謝您的訊息！😊\n\n很抱歉，目前小編正忙碌中，暫時無法即時回覆您的訊息。\n\n我們已收到您的留言，待同仁上線後，將會儘快為您回覆。\n\n感謝您的耐心等候與體諒！❤️",
        quickReply: FUNCTION_QUICK_REPLY,
      },
    ],
  });
}

// 僅在明確啟用 AUTO_UPDATE_WEBHOOK 且有 ngrok 時才嘗試更新 Webhook
async function updateWebhookUrl() {
  if (process.env.AUTO_UPDATE_WEBHOOK !== "true") {
    return;
  }

  try {
    console.log("嘗試獲取 ngrok URL...");
    const ngrokApiUrl = "http://localhost:4040/api/tunnels";
    const ngrokResponse = await axios.get(ngrokApiUrl);
    const ngrokUrl = ngrokResponse.data.tunnels[0].public_url;

    const lineApiUrl = "https://api.line.me/v2/bot/channel/webhook/endpoint";
    const response = await axios.put(
      lineApiUrl,
      { endpoint: `${ngrokUrl}/callback` },
      {
        headers: {
          Authorization: `Bearer ${CHANNEL_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (response.status === 200) {
      console.log("LINE Webhook URL 更新成功:", `${ngrokUrl}/callback`);
    } else {
      console.error("更新 Webhook 失敗:", response.data);
    }
  } catch (error) {
    console.error("更新 Webhook 發生錯誤:", error.message);
  }
}

// listen on port
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`伺服器正在運行於端口 ${port}`);
  updateWebhookUrl();
});