// Developed by Anuz Yadav, https://www.instagram.com/anuzz_yadu
import { xray } from "./xray.js";

const $ = (id) => document.getElementById(id);
const TRIES = [
  ["Fake wallet", "https://esewa.com.np.account-check.example/login"],
  ["The @ trick", "https://www.google.com@198.51.100.7/drive"],
  ["Lookalike letters", "https://аррӏе.example/id"],
  ["Sends you on", "http://news.example/go?next=https://prize.example/claim.apk"],
  ["A real one", "https://github.com/anuzyadav"],
];

function show() {
  const result = xray($("link").value);
  const film = $("film");
  film.classList.remove("scan");
  void film.offsetWidth;
  film.classList.add("scan");
  $("bones").replaceChildren();
  $("findings").replaceChildren();
  $("site").className = "";
  if (result.error) {
    $("lead").textContent = result.error;
    $("site").textContent = "";
    return;
  }
  const { site, parts, findings } = result;
  const bad = findings.some((f) => f.level === "danger");
  $("lead").textContent = site ? "This link goes to" : "This is not a normal web link";
  $("site").textContent = site ?? parts[0].text;
  $("site").classList.toggle("bad", bad);
  for (const { kind, text } of parts) {
    const bone = document.createElement("span");
    bone.className = kind;
    bone.textContent = text;
    $("bones").append(bone);
  }
  const list = findings.length ? findings
    : [{ level: "note", title: "No tricks found in the writing", detail: `Do you know ${site}? If the message was unexpected, type the address yourself.` }];
  for (const { level, title, detail } of list) {
    const item = document.createElement("li");
    const head = document.createElement("strong");
    const body = document.createElement("span");
    item.className = level;
    head.textContent = title;
    body.textContent = detail;
    item.append(head, body);
    $("findings").append(item);
  }
}

for (const [name, link] of TRIES) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.addEventListener("click", () => {
    $("link").value = link;
    show();
  });
  $("tries").append(button);
}
$("link").addEventListener("input", show);
$("form").addEventListener("submit", (event) => event.preventDefault());
$("link").value = TRIES[0][1];
show();
