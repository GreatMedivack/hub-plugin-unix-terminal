// Стиль unix-тем (web/style.css) включается ТОЛЬКО при активной unix-теме: плагин ставит на <html>
// класс unix-theme, когда выбрана тема этого плагина или личная unix-тема (id с «unix-» или имя «Unix ·…»).
// В «Системной» и чужих темах класса нет — страница стандартная. Выбранную тему хаб хранит в localStorage hub.theme
// и при смене шлёт событие hub-theme; если это когда-нибудь поменяется, стиль просто не включится (тема останется).
function isUnix() {
  try {
    const t = JSON.parse(localStorage.getItem("hub.theme") || "null");
    return !!t && (/(^|[:/])unix-/.test(String(t.id || "")) || String(t.theme?.name || "").startsWith("Unix ·"));
  } catch { return false; }
}
// Эмодзи с U+FE0F («показать как эмодзи»: ⚖️ 🛠️ 🎖️) Safari на iPhone рисует цветным шрифтом Apple, мимо знаков
// Terminus из шрифта темы; эмодзи без FE0F (🚨 🎨) на тех же скринах — знаками темы
// (чипы задач Jira, «Поток»). В unix-теме FE0F убирается из текста страницы и из текста, который рисуется на canvas
// («Поток» — canvas). Не трогаем: поля ввода и редактируемое (текст пользователя), FE0F внутри составных эмодзи (ZWJ,
// кейкапы) — их лигатуры в шрифте темы включают FE0F. Проверяется на iPhone; откат — версия 1.19.1
const VS16 = /(?<!‍\p{Extended_Pictographic})️(?![‍⃣])/gu;
const SKIP = "textarea, input, [contenteditable], script, style";
let on = false, watching = false;
const fix = (n) => {
  if (!n.data.includes("️") || n.parentElement?.closest(SKIP)) return;
  const v = n.data.replace(VS16, "");
  if (v !== n.data) n.data = v;
};
const walk = (root) => {
  if (root.nodeType === 3) return fix(root);
  if (root.nodeType !== 1 || root.closest?.(SKIP) || !root.textContent.includes("️")) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) fix(n);
};
const mo = new MutationObserver((list) => {
  for (const m of list) {
    if (m.type === "characterData") fix(m.target);
    else for (const a of m.addedNodes) walk(a);
  }
});
const C2D = window.CanvasRenderingContext2D?.prototype;
for (const k of ["fillText", "strokeText", "measureText"]) {
  const orig = C2D?.[k];
  if (orig) C2D[k] = function (text, ...rest) {
    return orig.call(this, on && typeof text === "string" && text.includes("️") ? text.replace(VS16, "") : text, ...rest);
  };
}

const sync = () => {
  on = isUnix();
  document.documentElement.classList.toggle("unix-theme", on);
  if (on && !watching) {
    walk(document.body);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    watching = true;
  } else if (!on && watching) { mo.disconnect(); watching = false; }
};

export default function register(hub) {
  hub.addStyle("web/style.css");
  hub.addStyle("web/panic.css");   // ядро 1.37+ уже вставило его из поля "css" (тогда ничего не добавит); старое — только так
  sync();
  window.addEventListener("hub-theme", sync);   // сменили тему в «Настройках» или ссылкой
  window.addEventListener("storage", (e) => { if (e.key === "hub.theme") sync(); });   // другая вкладка
}
