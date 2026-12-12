// quiz.js - 聖誕戀愛盲猜心理測驗模組
const quizState = new Map(); // 紀錄每位使用者的答題進度與選項

// 鍋序 foodpanda 店家連結
const FOODPANDA_STORE_URL =
  "https://www.foodpanda.com.tw/restaurant/jwtu/guo-xu?openExternalBrowser=1";

// 題庫設定（完全看不出是火鍋測驗）
const QUESTIONS = [
  {
    text: "🎄【聖誕戀愛心理測驗 1/3】\n平安夜收到 crush 傳來訊息：「今晚想一起過聖誕嗎？」你心裡第一個反應是？",
    options: [
      { label: "🔥 秒回「走啊！現在就出門」", value: "A" },
      { label: "❄️ 猶豫半天，回「想去但怕冷…」", value: "B" },
      { label: "✨ 已經想好要帶什麼小禮物了", value: "C" },
    ],
  },
  {
    text: "🎁【聖誕戀愛心理測驗 2/3】\n聖誕交換禮物抽到預算 500 元，你會挑哪一種禮物？",
    options: [
      { label: "🌶️ 讓人驚呼超酷的獵奇好物", value: "A" },
      { label: "🕯️ 暖暖香氛或毛茸茸小物", value: "B" },
      { label: "🧸 實用又貼心的經典款", value: "C" },
    ],
  },
  {
    text: "🎆【聖誕戀愛心理測驗 3/3】\n聖誕過完接著跨年，你最想跟喜歡的人待在哪裡？",
    options: [
      { label: "🎉 熱鬧派對現場，越嗨越好", value: "A" },
      { label: "🛋️ 兩個人安靜聊天的溫暖角落", value: "B" },
      { label: "🌌 吹涼風看夜景，再吃熱騰騰宵夜", value: "C" },
    ],
  },
];

// 4 種翻牌鍋物結果設定（品項名稱皆對應 index.js 內的 HOTPOT_MENU，圖片待替換）
const RESULTS = {
  A: {
    tag: "🔥 直球熱戀系",
    title: "你的命定鍋物：【麻辣鍋】",
    subtitle: "測了半天不是脫單指南，是你的聖誕開鍋指南！",
    desc: "你在感情裡敢愛敢衝、討厭拖泥帶水，就像滾燙紅油裡的香麻湯頭，一出場就能點燃全場氣氛！冷冷的冬天，只有香麻帶勁、夠過癮的麻辣鍋才配得上你的熱血靈魂。",
    color: "#C0392B",
    image: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961657.jpg?width=1200", // 待替換新圖片
  },
  B: {
    tag: "🧀 冬夜暖心系",
    title: "你的命定鍋物：【起司牛奶鍋】",
    subtitle: "測了半天不是脫單指南，是你的聖誕開鍋指南！",
    desc: "外表看起來慢熱安靜，其實內心比誰都溫柔細膩。你需要的是像毛毯一樣把你包住的溫暖陪伴，香醇牛奶高湯加上濃郁起司，一入口就能把整天的疲憊融化。",
    color: "#D4AC0D",
    image: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961667.jpg?width=1200", // 待替換新圖片
  },
  C: {
    tag: "✨ 儀式感滿分系",
    title: "你的命定鍋物：【沙茶鍋】",
    subtitle: "測了半天不是脫單指南，是你的聖誕開鍋指南！",
    desc: "你是最懂生活儀式感的貼心鬼，總能把身邊的人照顧得服服貼貼。就像香醇濃郁的招牌沙茶鍋，看似經典低調，一開鍋卻香氣撲鼻、鹹香夠味，怎麼搭都對味！",
    color: "#E67E22",
    image: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961656.jpg?width=1200", // 待替換新圖片
  },
  MIX: {
    tag: "🍃 微甜慢熟系",
    title: "你的命定鍋物：【原味鍋】",
    subtitle: "測了半天不是脫單指南，是你的聖誕開鍋指南！",
    desc: "表面上你在挑聖誕行程，其實心裡最渴望的是安穩、舒服、零壓力的相處節奏。不靠重口味掩飾的鮮甜經典原味湯底，暖胃又清爽，正是最懂你的冬季小確幸。",
    color: "#27AE60",
    image: "https://foodpanda.dhmedia.io/image/fd-tw/Products/148961655.jpg?width=1200", // 待替換新圖片
  },
};

// 產生帶有 Quick Reply 的題目訊息
function buildQuestionMessage(stepIndex) {
  const q = QUESTIONS[stepIndex];
  return {
    type: "text",
    text: q.text,
    quickReply: {
      items: q.options.map((opt) => ({
        type: "action",
        action: {
          type: "message",
          label: opt.label,
          text: opt.label, // 點擊後送出該選項文字
        },
      })),
    },
  };
}

// 計算最終結果並產生 Flex Message 卡片
function buildResultFlex(answers) {
  // 統計 A、B、C 出現次數
  const count = { A: 0, B: 0, C: 0 };
  answers.forEach((ans) => {
    if (count[ans] !== undefined) count[ans]++;
  });

  // 選出最多票的類型；若三題各選不同（1A1B1C）則歸類為 MIX
  let resultKey = "MIX";
  if (count.A >= 2) resultKey = "A";
  else if (count.B >= 2) resultKey = "B";
  else if (count.C >= 2) resultKey = "C";

  const res = RESULTS[resultKey];

  return {
    type: "flex",
    altText: `翻牌結果出爐！${res.title}`,
    contents: {
      type: "bubble",
      size: "mega",
      hero: {
        type: "image",
        url: res.image,
        size: "full",
        aspectRatio: "20:13",
        aspectMode: "cover",
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          {
            type: "text",
            text: res.tag,
            weight: "bold",
            size: "sm",
            color: res.color,
          },
          {
            type: "text",
            text: res.title,
            weight: "bold",
            size: "lg",
            wrap: true,
            color: "#111111",
          },
          {
            type: "text",
            text: res.subtitle,
            size: "xs",
            color: "#E74C3C",
            weight: "bold",
            wrap: true,
          },
          {
            type: "separator",
            margin: "md",
          },
          {
            type: "text",
            text: res.desc,
            size: "sm",
            color: "#444444",
            wrap: true,
            lineSpacing: "4px",
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            color: res.color,
            height: "sm",
            action: {
              type: "uri",
              label: "🛵 立即點這鍋（foodpanda）",
              uri: FOODPANDA_STORE_URL,
            },
          },
          {
            type: "button",
            style: "secondary",
            height: "sm",
            action: {
              type: "message",
              label: "🔄 再測一次",
              text: "聖誕戀愛測驗",
            },
          },
        ],
      },
    },
  };
}

// 處理測驗流程的主函式（若此訊息屬於測驗流程，回傳要 reply 的訊息物件；否則回傳 null）
function handleQuiz(userId, userText) {
  // 1. 觸發開始測驗
  if (
    userText === "聖誕戀愛測驗" ||
    userText === "命定鍋物測驗" ||
    userText === "心理測驗"
  ) {
    quizState.set(userId, { step: 0, answers: [] });
    return buildQuestionMessage(0);
  }

  // 2. 檢查該使用者是否正在測驗中
  if (!quizState.has(userId)) {
    return null; // 不在測驗中，交給原本的選單或關鍵字邏輯處理
  }

  const state = quizState.get(userId);
  const currentQ = QUESTIONS[state.step];
  const matchedOption = currentQ.options.find((opt) => opt.label === userText);

  // 如果使用者在測驗途中按了別的選單按鈕，自動清除測驗狀態，避免卡死
  if (!matchedOption) {
    quizState.delete(userId);
    return null;
  }

  // 紀錄這一題的選項
  state.answers.push(matchedOption.value);
  state.step += 1;

  // 3. 還有下一題 → 繼續出題
  if (state.step < QUESTIONS.length) {
    quizState.set(userId, state);
    return buildQuestionMessage(state.step);
  }

  // 4. 三題全答完 → 清除狀態並送出翻牌 Flex Message 結果卡
  quizState.delete(userId);
  return buildResultFlex(state.answers);
}

module.exports = { handleQuiz };