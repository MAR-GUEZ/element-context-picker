# Element Context Picker

Point at anything on a web page and copy exact DOM context for your AI coding agent.

![Element Context Picker](docs/banner-1280x640.png)

A tiny Chrome/Chromium extension (Manifest V3). Hover an element, see what it is, click it, and paste a precise context block into Claude Code, Cursor, Codex, Zed, or any other agent.

## Why I built this

- I really needed to **"point the finger"** at elements on a website in order to instruct AI agents. Describing "the third circle on the right" to a model is a waste of everyone's time.
- I am genuinely wary of the malware-ridden extensions and repos out there, so I built this one **clean, from scratch**. It is small, it has no network code, no telemetry, no remote code. Feel free to inspect every line.

## What it does

- Hover: outline box plus a label with tag, id/classes, and size.
- Captures the screen resolution, available area, device pixel ratio, window size, and viewport size alongside the element context.
- Click: copies a structured block with URL, title, best selector, positional fallback, nearest landmark section, DOM path, attributes, box, text, computed styles, and the element's HTML.
- Shift+click: add more elements and re-copy them as a numbered set.
- Esc: exit. Toolbar icon or `Alt+Shift+E` (`Option+Shift+E` on macOS) toggles it.

Selectors prefer stable hooks in this order: unique `id`, `data-*` attributes, `aria-label`/`name`/`role`, class combinations, and only then a positional path.

## Install

Works in Chromium, Google Chrome, Brave, Edge, and Vivaldi, on Linux and macOS.

1. Open the extensions page: `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (the one containing `manifest.json`).
4. Pin the extension to the toolbar.

On macOS you can install Google Chrome, or Chromium via Homebrew:

```
brew install --cask chromium
```

There is no store listing and no build step. The folder is the extension.

## Usage

1. Open any http/https page.
2. Press the toolbar icon or `Alt+Shift+E`.
3. Hover to inspect, click to copy.
4. Paste into your agent chat.

## Sample output

```text
## Browser element context
URL: https://example.com/pricing
Title: Pricing - Example
Screen: 2560x1440 - available 2560x1400 - DPR 1 - window 1440x900 - viewport 1440x820
Picker: v0.5.0

### Element
Selector: button[data-plan="pro"]
Fallback selector: section[data-pricing] > div > div:nth-of-type(2) > button:nth-of-type(1)
Landmark: section[data-pricing] - heading: "Plans that scale with you"
DOM path: html > body > main > section > div.pricing-grid > div:nth-of-type(2) > button.cta.is-active
Tag: <button class="cta is-active" data-plan="pro">
Attributes: data-plan="pro"; type="button"; aria-label="Choose Pro"
Box: 180x44 at (820, 560)
Text: "Choose Pro"
Styles: display=inline-flex; position=static; color=rgb(255,255,255); background-color=rgb(20,20,20); ...
HTML:
```html
<button class="cta is-active" data-plan="pro">Choose Pro</button>
```
```

## Privacy and security

- No network requests. No analytics. No telemetry. No remote code.
- Permissions requested: `activeTab`, `scripting`, `clipboardWrite`.
- Only runs on `http://` and `https://` pages, and only reads the DOM of the page you invoke it on.
- Everything is plain JS in three files (`manifest.json`, `background.js`, `content.js`). Read it before you trust it, then keep reading other people's code too.

## Limitations

- Top frame only: elements inside iframes are not pickable yet.
- Element HTML is truncated at 4000 characters per element.
- Does not run on `chrome://` pages or the Chrome Web Store.
- The fallback selector is positional and can break when the markup changes; that is why the stable selector is listed first.

## License

MIT. See [LICENSE](LICENSE).
