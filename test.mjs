// Developed by Anuz Yadav, https://www.instagram.com/anuzz_yadu
import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeLabel, distance, glance, xray } from "./xray.js";

const levels = (link) => xray(link).findings.map((f) => f.level);
const titles = (link) => xray(link).findings.map((f) => f.title).join("; ");

test("finds the real site behind long names", () => {
  assert.equal(xray("https://esewa.com.np.account-check.example/login").site, "account-check.example");
  assert.equal(xray("https://a.b.shop.com.np/x").site, "shop.com.np");
  assert.equal(xray("https://someone.github.io/").site, "someone.github.io");
});

test("the parts join back into the link", () => {
  const link = "https://www.shop.com.np:8443/a/b?c=d#e";
  assert.equal(xray(link).parts.map((p) => p.text).join(""), link);
});

test("decodes punycode as RFC 3492 says", () => {
  assert.equal(decodeLabel("xn--mnchen-3ya"), "münchen");
  assert.equal(decodeLabel("xn--80ak6aa92e"), "аррӏе");
  assert.equal(decodeLabel("xn--ihqwcrb4cv8a8dqg056pqjye"), "他们为什么不说中文");
  for (const word of ["नेपाल", "ελλάδα", "日本語", "bücher"]) {
    assert.equal(decodeLabel(new URL(`https://${word}.example`).hostname.split(".")[0]), word);
  }
});

test("everything before an @ is bait", () => {
  const { site } = xray("https://www.google.com@198.51.100.7/drive");
  assert.equal(site, "198.51.100.7");
  assert.match(titles("https://www.google.com@198.51.100.7/drive"), /bait.*number/);
});

test("addresses hidden as one big number are unmasked", () => {
  assert.equal(xray("http://3325256711/").site, "198.51.100.7");
});

test("lookalike letters are caught", () => {
  assert.equal(glance("раураl"), "paypal");
  assert.match(titles("https://раураl.com/"), /paypal/);
  assert.match(titles("https://g00gle.com/"), /Dressed up as google/);
  assert.match(titles("https://faceb00k-login.com/"), /Borrows the name facebook/);
  assert.match(titles("https://amazom.com/"), /One letter away from amazon/);
});

test("real sites raise no alarm", () => {
  for (const link of ["https://github.com/anuzyadav", "https://esewa.com.np/#/home", "https://mail.google.com/mail/u/0", "https://en.wikipedia.org/wiki/Nepal", "https://www.bbc.co.uk/news", "https://pineapple.com/"]) {
    assert.ok(!levels(link).includes("danger"), `${link}: ${titles(link)}`);
    assert.ok(!levels(link).includes("care"), `${link}: ${titles(link)}`);
  }
});

test("code links, programs and redirects are explained", () => {
  assert.equal(levels("javascript:alert(1)")[0], "danger");
  assert.match(titles("https://files.example/app.apk"), /downloads a program/);
  assert.match(titles("https://news.example/go?next=https://prize.example/"), /send you on/);
  assert.match(titles("https://bit.ly/abc"), /shortened/);
});

test("bad input gets a helpful answer, not a crash", () => {
  assert.match(xray("  ").error, /Paste/);
  assert.match(xray("https://").error, /complete/);
  assert.match(xray("hello world").error, /complete/);
  assert.ok(xray("https://x.example/%E0%A4%A").site);
});

test("counts edits, including swapped letters", () => {
  assert.equal(distance("esewa", "eswea"), 1);
  assert.equal(distance("khalti", "khati"), 1);
  assert.equal(distance("", "abc"), 3);
});
