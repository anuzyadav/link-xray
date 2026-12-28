# Link X-ray

Paste a suspicious link and see where it really goes, without opening it.

**[Check a link](https://anuzyadav.github.io/link-xray/)**

[![A fake wallet link taken apart, with its real site shown large](preview.jpg)](https://anuzyadav.github.io/link-xray/)

It shows the one part of a link that matters, the site you would land on, and explains the tricks in plain words:

- a famous name used as decoration (`esewa.com.np.account-check.example`)
- bait before an `@`
- lookalike letters from other alphabets, and names one letter off
- bare IP addresses, including ones hidden as a single number
- shortened links, redirects, app downloads, invisible characters and unencrypted pages

Everything runs in your browser. The page has a content security policy that blocks it from sending anything anywhere.

## What it cannot do

It reads how a link is written. It does not visit the site, so a clean result does not prove that a site is honest. The list of well-known names is short and lives at the top of [`xray.js`](xray.js), where it is easy to add more.

```
npm start   # then open http://localhost:8000
npm test
```

## Credits

- Web address endings: [tldts-icann](https://github.com/remusao/tldts) by Rémi Berson, MIT ([licence](LICENSE-tldts.txt)).
- Font: Bricolage Grotesque, SIL Open Font License 1.1.

Developed by [Anuz Yadav](https://www.instagram.com/anuzz_yadu/). MIT licence.
