# Accessibility

Rustmin aims to be usable by everyone who manages an admin panel, including people who use a keyboard, a screen reader, zoom, or reduced-motion settings. We treat accessibility problems as bugs.

## What's in place

- **Keyboard:** every control is a native button, link or form field, so it is reachable with Tab. Focus is shown with a visible outline. Dialogs, menus and the mobile navigation drawer close with Escape, and opening a dialog moves focus into it. The header search opens with Ctrl+K.
- **Screen readers:** icon-only buttons have labels, decorative icons are hidden, charts have text labels, and menus and tabs expose their state (`aria-expanded`, `aria-selected`, `aria-current`). Form errors are shown next to their fields and summarised above the form.
- **Motion and transparency:** animations turn off with `prefers-reduced-motion`. With `prefers-reduced-transparency`, the glass effect is replaced by solid surfaces. **Settings › General › Glass effect** can also turn it off for everyone using that browser.
- **Themes:** dark and light modes, with the choice saved per browser.
- **Responsive layout:** works from small phones to wide screens, and with browser zoom.

## Known limitations

- Rustmin has **not been audited** against WCAG. We aim for WCAG 2.2 level AA but can't claim conformance yet.
- Focus is not yet trapped inside open dialogs, so Tab can move behind them.
- Text over the glass effect can have lower contrast on busy backgrounds. If that's a problem, set the glass effect to "Frosted" or "Off".
- Charts are drawn as SVG. Their values are available on hover but don't yet have a full text or table alternative.
- Toast notifications are not yet announced to screen readers through a live region.

## Supported environments

Recent versions of Chrome, Edge, Firefox and Safari on desktop and mobile. The refraction part of the glass effect works in Chromium browsers only; other browsers show a frosted effect.

## Reporting a barrier

If something in Rustmin is hard or impossible to use, please [open an issue](https://github.com/nayanthakor/rustmin/issues/new?template=bug_report.yml&labels=accessibility) and describe what you were trying to do, what got in the way, and your browser and assistive technology. Accessibility reports get priority.
