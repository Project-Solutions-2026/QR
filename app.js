const hub = window.SolutionsHub;
const $ = (id) => document.getElementById(id);
const QUIET = 4; // blank border, in modules, that scanners need around a code

qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];

let kind = "text";
let current = null; // { text, n, dark(r, c) } for the code on screen

function say(id, text, cls) {
  $(id).textContent = text;
  $(id).className = "status" + (cls ? " " + cls : "");
}

// ---- Tabs ----
for (const t of document.querySelectorAll(".tab")) {
  t.onclick = () => {
    for (const x of document.querySelectorAll(".tab")) x.classList.toggle("on", x === t);
    for (const p of document.querySelectorAll(".pane")) p.classList.toggle("hidden", p.dataset.pane !== t.dataset.tab);
  };
}
for (const k of document.querySelectorAll(".kind")) {
  k.onclick = () => {
    kind = k.dataset.kind;
    for (const x of document.querySelectorAll(".kind")) x.classList.toggle("on", x === k);
    for (const p of document.querySelectorAll(".kpane")) p.classList.toggle("hidden", p.dataset.k !== kind);
    update();
  };
}

// ---- Making ----
function textToEncode() {
  if (kind === "text") return $("t-text").value.trim() ? $("t-text").value.replace(/\s+$/, "") : "";
  if (kind === "wifi") {
    if (!$("w-ssid").value && !$("w-pass").value) return "";
    return Codes.wifi({ ssid: $("w-ssid").value, password: $("w-pass").value, security: $("w-sec").value, hidden: $("w-hidden").checked });
  }
  const c = { name: $("c-name").value.trim(), phone: $("c-phone").value.trim(), email: $("c-email").value.trim(), org: $("c-org").value.trim(), website: $("c-web").value.trim() };
  if (!Object.values(c).some(Boolean)) return "";
  return Codes.contact(c);
}

function build(text) {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  return { text, n, dark: (r, c) => qr.isDark(r, c) };
}

function draw(canvas, code, px) {
  const size = (code.n + QUIET * 2) * px;
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < code.n; r++) for (let c = 0; c < code.n; c++) if (code.dark(r, c)) ctx.fillRect((c + QUIET) * px, (r + QUIET) * px, px, px);
  return canvas;
}

// Reads the finished code back with the same scanner used for reading, to be sure it works.
function verify(code) {
  const cv = draw(document.createElement("canvas"), code, 6);
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, cv.width, cv.height);
  const r = jsQR(img.data, cv.width, cv.height);
  return !!r && r.data === code.text;
}

let timer = null;
function update() {
  clearTimeout(timer);
  timer = setTimeout(render, 120);
}

function render() {
  current = null;
  $("save-png").disabled = true; $("save-svg").disabled = true;
  say("make-status", ""); say("check", "");
  let text;
  try { text = textToEncode(); } catch (e) { showEmpty(); say("make-status", e.message, "bad"); return; }
  if (!text) { showEmpty(); return; }
  let code;
  try { code = build(text); }
  catch (e) { showEmpty(); say("make-status", "That's too much to fit in one QR code. Try a shorter link or less text.", "bad"); return; }
  const px = Math.max(1, Math.floor(256 / (code.n + QUIET * 2)));
  draw($("cv"), code, px);
  $("box").classList.remove("empty");
  if (verify(code)) {
    current = code;
    $("save-png").disabled = false; $("save-svg").disabled = false;
    say("check", "Checked: this code scans correctly.", "ok");
    if (code.n > 73) say("make-status", "This code is quite dense. Print it large, or use a shorter link, so phones can read it easily.");
  } else {
    say("check", "This code didn't read back correctly, so it can't be saved. Try shortening the text.", "bad");
  }
}

function showEmpty() { $("box").classList.add("empty"); }

for (const id of ["t-text", "w-ssid", "w-pass", "c-name", "c-phone", "c-email", "c-org", "c-web"]) $(id).addEventListener("input", update);
for (const id of ["w-sec", "w-hidden"]) $(id).addEventListener("change", update);

function fileBase() {
  let base = "qr-code";
  if (kind === "wifi" && $("w-ssid").value) base = "wifi-" + $("w-ssid").value;
  if (kind === "contact" && $("c-name").value) base = "contact-" + $("c-name").value;
  return base.replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "qr-code";
}

$("save-png").onclick = async () => {
  if (!current) return;
  const target = Number($("size").value);
  const px = Math.max(1, Math.floor(target / (current.n + QUIET * 2)));
  const cv = draw(document.createElement("canvas"), current, px);
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  try {
    const ok = await hub.files.save({ name: fileBase() + ".png", data: blob });
    if (ok) say("make-status", "Saved.", "ok");
  } catch (e) { say("make-status", e.message, "bad"); }
};

$("save-svg").onclick = async () => {
  if (!current) return;
  const size = current.n + QUIET * 2;
  let path = "";
  for (let r = 0; r < current.n; r++) for (let c = 0; c < current.n; c++) if (current.dark(r, c)) path += "M" + (c + QUIET) + " " + (r + QUIET) + "h1v1h-1z";
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" shape-rendering="crispEdges">' +
    '<rect width="' + size + '" height="' + size + '" fill="#ffffff"/><path fill="#000000" d="' + path + '"/></svg>\n';
  try {
    const ok = await hub.files.save({ name: fileBase() + ".svg", data: svg });
    if (ok) say("make-status", "Saved.", "ok");
  } catch (e) { say("make-status", e.message, "bad"); }
};

// ---- Reading ----
function decodeImage(source) {
  const w = source.width, h = source.height;
  const scale = Math.min(1, 1600 / Math.max(w, h));
  const tries = scale < 1 ? [scale, 1] : [1];
  for (const s of tries) {
    const cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
    const canvas = document.createElement("canvas");
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(source, 0, 0, cw, ch);
    const r = jsQR(ctx.getImageData(0, 0, cw, ch).data, cw, ch, { inversionAttempts: "attemptBoth" });
    if (r && r.data) return r.data;
  }
  return null;
}

let lastRead = { text: "", copy: "", url: "" };

function showResult(text) {
  const d = Codes.describe(text);
  const titles = { link: "A link", wifi: "Wi-Fi network", contact: "Contact card", text: "Text", secret: "Two-factor sign-in code" };
  $("r-title").textContent = d.title || titles[d.kind] || "Text";
  const dl = $("r-fields");
  dl.textContent = "";
  for (const [k, v] of d.fields || []) {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = v;
    dl.append(dt, dd);
  }
  $("r-text").textContent = d.kind === "link" || d.kind === "text" ? text : "";
  $("r-note").classList.toggle("hidden", !d.note && d.kind !== "link");
  $("r-note").textContent = d.note || (d.kind === "link" ? "Check the address carefully before opening it. QR codes are an easy way to hide a fake website." : "");
  $("r-open").classList.toggle("hidden", d.kind !== "link");
  $("r-copy").textContent = d.kind === "wifi" && d.copy ? "Copy password" : "Copy";
  $("r-copy").classList.toggle("hidden", d.kind === "secret");
  lastRead = { text, copy: d.kind === "wifi" ? d.copy || text : text, url: d.url || "" };
  $("r-copied").textContent = "";
  $("result").classList.remove("hidden");
}

$("read-open").onclick = async () => {
  $("result").classList.add("hidden");
  say("read-status", "");
  try {
    const f = await hub.files.open({ as: "bytes", extensions: ["png", "jpg", "jpeg", "webp", "bmp", "gif"], title: "choose a picture with a QR code" });
    if (!f) return;
    say("read-status", "Looking for a QR code...");
    let bmp;
    try { bmp = await createImageBitmap(new Blob([f.bytes])); }
    catch (e) { say("read-status", "That picture couldn't be opened. Try a PNG or JPEG.", "bad"); return; }
    const text = decodeImage(bmp);
    if (!text) { say("read-status", "No QR code found in that picture. Try a closer, sharper picture of the code.", "bad"); return; }
    say("read-status", "");
    showResult(text);
  } catch (e) { say("read-status", e.message, "bad"); }
};

$("r-copy").onclick = async () => {
  try { await hub.copy(lastRead.copy); $("r-copied").textContent = "Copied"; setTimeout(() => { $("r-copied").textContent = ""; }, 1800); }
  catch (e) { $("r-copied").textContent = e.message; }
};
$("r-open").onclick = () => { if (lastRead.url) hub.openLink(lastRead.url).catch((e) => say("read-status", e.message, "bad")); };

hub.ready.then(() => {});
