# Accessible shop sections

Three Shopify theme sections built to work for more shoppers: people using a keyboard, a screen reader, a small phone, larger text, or a browser where JavaScript failed to load.

I run a small UK online shop and wanted it to be accessible for everyone. These started as sections in that shop's theme. I've rewritten them here without the shop's branding so other small shops can use them for free.

This is a new project (version 0.1.0).

## What's in it

| Section | What it does | Without JavaScript |
| --- | --- | --- |
| `acs-size-slider` | Slide to a measurement and it names the size, with a link to a version in stock | Lists every size with its own link |
| `acs-photo-strip` | A sideways row of product photos with arrows | Still scrolls, and every photo is a link |
| `acs-questions` | Questions that open and close | Works the same |

## Accessibility choices

- The slider is the browser's own range input, so arrow keys, Home and End work. Screen readers hear the measurement and the size together, such as "104 centimetres, Size M".
- You choose the slider's background colour, and its text turns black or white, whichever has more contrast.
- The strip's arrows keep keyboard focus when they reach either end.
- Things you press are at least 44px in both directions.
- The page doesn't scroll sideways on a 320px screen.
- Scrolling animation is off for people who ask their device for less motion.

## Add it to your theme

Try it on a copy of your theme first.

1. In Shopify, go to **Online Store > Themes**, duplicate your theme, then choose **Edit code** on the copy.
2. Copy the files from `sections/` into your theme's `sections` folder.
3. Copy the two files from `assets/` into your theme's `assets` folder.
4. Open the theme editor and choose **Add section**.

For the slider, list sizes smallest first, and make each size's "Option value on the product" match the product exactly.

## Run the checks

You need Node 22 or later and Google Chrome.

```sh
npm install
npm test
npm run demo
```

`npm run demo` writes a sample page to `demo/index.html`. To test with Microsoft Edge, set `BROWSER_CHANNEL` to `msedge`.

The tests open the sections in a real browser, run [axe](https://github.com/dequelabs/axe-core), and check keyboard use, contrast, button sizes, a 320px screen and JavaScript turned off.

## What hasn't been checked

- Automatic checks only find some accessibility problems. Nobody who uses a screen reader day to day has tested these yet, and I don't claim they meet WCAG.
- The tests use a small stand-in for Shopify. These rewritten versions haven't been tried in a live Shopify theme yet.
- Your theme's own fonts and styles can change the result, so check the finished page too.

## What's next

- Test in a live theme, and with NVDA and VoiceOver
- Share more sections from the shop as they're cleaned up
- I'm also working on TikTok Shop videos. Anything reusable for making those easier to follow, such as captions, may be shared later. There's nothing for that here yet.

## Help out

Bug reports are welcome, especially from people who use assistive technology. Please say which browser and assistive technology you used, and what happened. For code changes, run `npm test` first.

## How it was made

Built with help from Claude Code. Released under the [MIT licence](LICENSE).
