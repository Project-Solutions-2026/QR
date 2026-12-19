// Building and understanding the text inside QR codes: links, Wi-Fi details and contact cards.

const Codes = (() => {
  // Wi-Fi codes (the format phones understand): WIFI:T:WPA;S:name;P:password;H:true;;
  const wifiEscape = (s) => String(s).replace(/([\\;,:"])/g, "\\$1");

  function wifi({ ssid, password, security, hidden }) {
    if (!ssid) throw new Error("Type the network name.");
    const t = security === "nopass" ? "nopass" : security;
    if (t !== "nopass" && !password) throw new Error("Type the Wi-Fi password, or choose No password.");
    let s = "WIFI:T:" + t + ";S:" + wifiEscape(ssid) + ";";
    if (t !== "nopass") s += "P:" + wifiEscape(password) + ";";
    if (hidden) s += "H:true;";
    return s + ";";
  }

  // Contact cards (vCard 3.0). Values are escaped so commas, semicolons and new lines can't break the card.
  const vEscape = (s) => String(s).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

  function contact({ name, phone, email, org, website }) {
    if (!name && !phone && !email) throw new Error("Add at least a name, a phone number or an email address.");
    const lines = ["BEGIN:VCARD", "VERSION:3.0"];
    const n = String(name || "").trim();
    const parts = n.split(/\s+/);
    const last = parts.length > 1 ? parts.pop() : "";
    lines.push("N:" + vEscape(last) + ";" + vEscape(parts.join(" ")) + ";;;");
    lines.push("FN:" + vEscape(n || phone || email));
    if (org) lines.push("ORG:" + vEscape(org));
    if (phone) lines.push("TEL;TYPE=CELL:" + vEscape(phone));
    if (email) lines.push("EMAIL:" + vEscape(email));
    if (website) lines.push("URL:" + vEscape(website));
    lines.push("END:VCARD");
    return lines.join("\n");
  }

  // ---- Reading ----
  function splitWifi(body) {
    const out = {};
    let key = "", val = "", inKey = true;
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === "\\" && i + 1 < body.length) { (inKey ? (key += body[++i]) : (val += body[++i])); continue; }
      if (inKey && c === ":") { inKey = false; continue; }
      if (c === ";") { if (key) out[key.toUpperCase()] = val; key = ""; val = ""; inKey = true; continue; }
      if (inKey) key += c; else val += c;
    }
    if (key) out[key.toUpperCase()] = val;
    return out;
  }

  const vUnescape = (s) => s.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");

  function readContact(text) {
    const unfolded = text.replace(/\r?\n[ \t]/g, "");
    const fields = [];
    const label = { FN: "Name", ORG: "Organisation", TEL: "Phone", EMAIL: "Email", URL: "Website", ADR: "Address", TITLE: "Job title", NOTE: "Note" };
    for (const line of unfolded.split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z-]+)(;[^:]*)?:(.*)$/);
      if (!m) continue;
      const k = m[1].toUpperCase();
      if (!label[k]) continue;
      let v = m[3];
      if (k === "ADR") v = v.split(";").filter(Boolean).join(", ");
      fields.push([label[k], vUnescape(v)]);
    }
    return fields;
  }

  // Works out what a scanned code holds, for showing it in plain words.
  function describe(text) {
    const t = String(text);
    if (/^https?:\/\/\S+$/i.test(t.trim())) return { kind: "link", url: t.trim() };
    if (/^WIFI:/i.test(t)) {
      const f = splitWifi(t.slice(5));
      const sec = { WPA: "WPA/WPA2/WPA3", WPA2: "WPA2", WPA3: "WPA3", WEP: "WEP", NOPASS: "None" }[String(f.T || "nopass").toUpperCase()] || f.T;
      const fields = [["Network", f.S || ""], ["Security", sec]];
      if (f.P) fields.push(["Password", f.P]);
      if (/^true$/i.test(f.H || "")) fields.push(["Hidden network", "Yes"]);
      return { kind: "wifi", fields, copy: f.P || "" };
    }
    if (/^BEGIN:VCARD/i.test(t)) return { kind: "contact", fields: readContact(t) };
    if (/^mailto:/i.test(t)) return { kind: "fields", title: "Email address", fields: [["Email", decodeURIComponent(t.slice(7).split("?")[0])]] };
    if (/^tel:/i.test(t)) return { kind: "fields", title: "Phone number", fields: [["Phone", t.slice(4)]] };
    if (/^otpauth(-migration)?:\/\//i.test(t)) return { kind: "secret", note: "This is a two-factor sign-in code. Add it to Authenticator instead, and don't share it." };
    return { kind: "text" };
  }

  return { wifi, contact, describe, splitWifi };
})();
