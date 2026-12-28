// Takes a link apart and explains what it does. Nothing here opens the link.
// Developed by Anuz Yadav, https://www.instagram.com/anuzz_yadu
import { parse as split } from "./tldts.js";

// Names that fake links often borrow, with the site each one really uses.
export const KNOWN = {
  esewa: ["esewa.com.np"], khalti: ["khalti.com"], google: ["google.com"], gmail: ["gmail.com", "google.com"],
  facebook: ["facebook.com"], instagram: ["instagram.com"], whatsapp: ["whatsapp.com"], paypal: ["paypal.com"],
  microsoft: ["microsoft.com"], apple: ["apple.com"], amazon: ["amazon.com"], netflix: ["netflix.com"],
  github: ["github.com"], linkedin: ["linkedin.com"], telegram: ["telegram.org"], binance: ["binance.com"],
};
const SHORTENERS = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy", "ow.ly", "shorturl.at", "tiny.cc"]);
// Free hosts where each name in front belongs to a different person.
const HOSTS = ["github.io", "gitlab.io", "pages.dev", "workers.dev", "vercel.app", "netlify.app", "web.app", "firebaseapp.com", "herokuapp.com",
  "onrender.com", "blogspot.com", "wixsite.com", "weebly.com", "webflow.io", "glitch.me", "replit.app", "000webhostapp.com", "azurewebsites.net", "cloudfront.net", "ngrok.io", "ngrok-free.app"];
const RISKY_FILES = /\.(apk|exe|scr|msi|bat|cmd|js|vbs|jar|iso|dmg|ps1|lnk)$/i;

// Letters from other alphabets that look like Latin ones.
const TWINS = {
  а: "a", е: "e", о: "o", р: "p", с: "c", х: "x", у: "y", і: "i", ј: "j", ѕ: "s", һ: "h", ԁ: "d", ԛ: "q", ԝ: "w", к: "k", м: "m", т: "t", в: "b", н: "h",
  α: "a", ο: "o", ρ: "p", ν: "v", ι: "i", κ: "k", τ: "t", υ: "u", ε: "e", ı: "i", ɡ: "g", ł: "l", ø: "o", đ: "d", ʟ: "l",
};

/** Splits a host into the name someone owns, what is in front of it and its ending. */
function parse(host) {
  const info = split(host);
  const ending = HOSTS.find((name) => host.endsWith(`.${name}`));
  if (!ending) return info;
  const labels = host.slice(0, -ending.length - 1).split(".");
  const own = labels.pop();
  return { ...info, domain: `${own}.${ending}`, domainWithoutSuffix: own, subdomain: labels.join("."), publicSuffix: ending };
}

/** RFC 3492: "xn--" labels back to the letters people see. */
export function decodeLabel(label) {
  if (!label.startsWith("xn--")) return label;
  const text = label.slice(4);
  const cut = text.lastIndexOf("-");
  const out = cut > 0 ? [...text.slice(0, cut)] : [];
  let [n, i, bias] = [128, 0, 72];
  for (let at = cut > 0 ? cut + 1 : 0; at < text.length;) {
    const start = i;
    for (let weight = 1, k = 36; ; k += 36) {
      const code = text.charCodeAt(at++);
      const digit = code >= 97 && code <= 122 ? code - 97 : code >= 48 && code <= 57 ? code - 22 : NaN;
      if (Number.isNaN(digit)) return label;
      i += digit * weight;
      const edge = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
      if (digit < edge) break;
      weight *= 36 - edge;
    }
    const length = out.length + 1;
    let delta = start === 0 ? Math.floor(i / 700) : (i - start) >> 1;
    delta += Math.floor(delta / length);
    let k = 0;
    for (; delta > 455; k += 36) delta = Math.floor(delta / 35);
    bias = k + Math.floor((36 * delta) / (delta + 38));
    n += Math.floor(i / length);
    i %= length;
    if (n > 0x10ffff) return label;
    out.splice(i++, 0, String.fromCodePoint(n));
  }
  return out.join("");
}

/** What a name looks like at a glance: accents dropped, lookalike letters swapped. */
export function glance(name) {
  const plain = [...name.normalize("NFD").replace(/\p{M}/gu, "")].map((c) => TWINS[c] ?? c).join("");
  return plain.replace(/0/g, "o").replace(/[1|]/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w");
}

/** How many single edits, swaps included, separate two words. */
export function distance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const scriptsIn = (label) =>
  ["Latin", "Cyrillic", "Greek", "Armenian", "Cherokee"].filter((s) => new RegExp(`\\p{Script=${s}}`, "u").test(label));

/**
 * Returns { error } or { site, parts, findings }.
 * parts rebuild the link in order; findings are { level: "danger" | "care" | "note", title, detail }.
 */
export function xray(input) {
  const typed = input.trim().replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "");
  if (!typed) return { error: "Paste a link to look inside it." };
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:(?!\d+(\/|$))/i.test(typed) ? typed : `https://${typed}`);
  } catch {
    return { error: "That is not a complete link. Check that you copied all of it." };
  }
  const findings = [];
  const add = (level, title, detail) => findings.push({ level, title, detail });

  if (!/^https?:$/.test(url.protocol)) {
    if (/^(javascript|data|vbscript|file|blob):$/.test(url.protocol)) {
      add("danger", "This runs code or opens a file", `A link that starts with ${url.protocol} is not a web page. Do not open it.`);
    } else add("care", `This opens an app, not a web page`, `Links that start with ${url.protocol} hand over to a program on your device.`);
    return { site: null, parts: [{ kind: "scheme", text: url.protocol }, { kind: "path", text: url.href.slice(url.protocol.length) }], findings };
  }

  const info = parse(url.hostname);
  const shownHost = url.hostname.split(".").map(decodeLabel).join(".");
  const base = info.isIp ? url.hostname : info.domain ?? url.hostname;
  const site = base.split(".").map(decodeLabel).join(".");
  const before = info.isIp || !info.subdomain ? "" : `${info.subdomain.split(".").map(decodeLabel).join(".")}.`;

  const parts = [{ kind: "scheme", text: `${url.protocol}//` }];
  if (url.username || url.password) parts.push({ kind: "bait", text: `${decodeURIComponentSafe(url.username)}${url.password ? ":…" : ""}@` });
  if (before) parts.push({ kind: "sub", text: before });
  parts.push({ kind: "site", text: site });
  if (url.port) parts.push({ kind: "port", text: `:${url.port}` });
  if (url.pathname !== "/") parts.push({ kind: "path", text: decodeURIComponentSafe(url.pathname) });
  if (url.search) parts.push({ kind: "query", text: url.search });
  if (url.hash) parts.push({ kind: "hash", text: url.hash });

  if (typed.length !== input.trim().length) add("danger", "Hidden characters", "The link had invisible characters in it. They can make it read differently from what it is.");
  if (url.username) add("danger", "The start is bait", `Everything before the @ is thrown away by the browser. You would land on ${site}.`);
  if (info.isIp) add("danger", "A number instead of a name", "Real services use a name you can recognise, not a bare address like this one.");

  // Whose name is it using?
  const own = info.isIp ? "" : decodeLabel((info.domainWithoutSuffix ?? "").toLowerCase());
  const looks = glance(own);
  const official = Object.values(KNOWN).some((sites) => sites.includes(base));
  let copied = false;
  if (!official && own) {
    for (const [brand, sites] of Object.entries(KNOWN)) {
      const real = sites[0];
      const words = looks.split("-");
      if (own !== brand && looks === glance(brand)) {
        add("danger", `Dressed up as ${brand}`, `The name uses lookalike letters. The real site is ${real}.`);
      } else if (own === brand) {
        add("care", `${brand}, but not the usual address`, `The main site is ${real}. This one ends differently, so check that it belongs to them.`);
      } else if (words.includes(glance(brand)) || (brand.length > 5 && looks.includes(glance(brand)))) {
        add("danger", `Borrows the name ${brand}`, `Anyone can register a name with "${brand}" in it. The real site is ${real}.`);
      } else if (brand.length > 4 && distance(looks, glance(brand)) === 1) {
        add("danger", `One letter away from ${brand}`, `This is spelled almost the same. The real site is ${real}.`);
      } else continue;
      copied = true;
      break;
    }
    if (!copied) {
      const hit = Object.keys(KNOWN).find((brand) => before.split(/[.-]/).some((word) => glance(word) === glance(brand)));
      if (hit) add("danger", `${hit} is only decoration here`, `The owner of ${site} can put any word in front of it. The real site is ${KNOWN[hit][0]}.`);
    }
  }
  const mixed = shownHost.split(".").find((label) => scriptsIn(label).length > 1);
  if (mixed) add("danger", "Two alphabets in one name", `"${mixed}" mixes ${scriptsIn(mixed).join(" and ")} letters, a common way to fake a name.`);
  else if (url.hostname.includes("xn--")) add("care", "Letters outside a to z", `Written in plain code this site is ${url.hostname}.`);

  if (url.protocol === "http:") add("care", "Not encrypted", "It uses http, so others on the network can read or change the page. Never type a password there.");
  if (SHORTENERS.has(base)) add("care", "A shortened link", "The real destination is hidden until you open it. Ask the sender for the full link.");
  if (url.port) add("care", "An unusual door", `Port ${url.port} is not what normal websites use.`);
  if (before.split(".").length > 4) add("care", "A long name in front", "Many words before the site name can push the real one off a phone screen.");
  if (RISKY_FILES.test(url.pathname)) add("danger", "This downloads a program", `The link ends in ${url.pathname.match(RISKY_FILES)[0]}. Only install apps from places you trust.`);
  for (const [key, value] of url.searchParams) {
    if (!/^(https?:)?\/\//i.test(value)) continue;
    let next;
    try {
      next = new URL(value, url).hostname;
    } catch {
      continue;
    }
    if (parse(next).domain !== parse(url.hostname).domain) {
      add("care", "It may send you on", `The part "${key}" holds another address: ${next}.`);
      break;
    }
  }
  if (!info.isIp && !info.isIcann) add("note", "Not a public web address", `".${info.publicSuffix ?? site}" is not a normal ending for a website.`);
  if (official) add("note", "A site I know", `${site} is the real address of a well-known service.`);

  return { site, parts, findings };
}

function decodeURIComponentSafe(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
