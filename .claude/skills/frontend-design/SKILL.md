---
name: frontend-design
description: UI and UX rules for this repository - visual identity, responsive mobile-first layout, typography, spacing, accessibility, loading/empty/error states and motion with CSS Modules. Use when creating or changing anything visible, from a button colour to a new screen.
---

# Frontend design

## 1. Look before designing

1. Read `src/styles/globals.css`, the CSS Module of the area you change, and the neighbouring components.
2. For the messaging screens, open the wireframes in `sketches/` (`list-*` and `conv-*`, mobile and desktop). They define the layout; the visual style is free.
3. Match the size of the change to the request. "Change this button's colour" changes one declaration, not the button's design.

## 2. Existing identity

| Element | Current value |
|---|---|
| Styling | CSS Modules next to their component, plus `src/styles/globals.css`. No Tailwind, CSS-in-JS or component library |
| Accent | Orange `#ec6e24`, used for hover, focus and active states |
| Neutrals | Borders `#eaeaea`, code background `#e1e1e1`, black text on white |
| Font | System font stack from `globals.css` |
| Shape | 1px borders, `10px` radius on cards, `5px` on small elements |
| Motion | `0.15s ease` on colour and border |
| Breakpoint | `600px` |

There are no design tokens yet. When a value is needed in several new places, define it once as a CSS custom property in `:root` in `globals.css`. Do not convert existing styles along the way.

`#ec6e24` on white has a contrast of about 3:1. That is enough for borders, icons and large text, but **not for normal-size text**, which needs 4.5:1. White text on that orange has the same limit.

## 3. Layout and responsiveness

- Write the mobile layout first, then add `@media (min-width: …)` for larger screens. The existing `max-width` query can stay.
- Check at 375, 768 and 1280 px, plus 320 px for overflow. There must be no horizontal scroll.
- Use flexbox, grid, `min()`, `max()` and `clamp()` before adding breakpoints. Avoid fixed heights around text.
- Touch targets are at least 44 × 44 px on mobile.
- Long names, long words and long messages must wrap or truncate cleanly: `overflow-wrap: anywhere`, and `min-width: 0` in flex and grid children.
- For full-height mobile screens use `100dvh`, so the browser bars and the keyboard do not hide the message field.

## 4. Typography, spacing and hierarchy

- Use `rem` for type and spacing. Keep to a small spacing scale (0.25, 0.5, 1, 1.5, 2, 4 rem).
- One main action per screen, one `h1` per page, and heading levels in order.
- Show importance with size, weight and space before using colour.
- Body text is at least 1rem, with a line height around 1.5 and lines of 75 characters at most.

## 5. Avoid the generated look

No gradient heroes, glass effects, emoji used as icons, identical three-card grids, decorative statistics or shadows on everything. This is a messaging product: conversations and messages take the space, and decoration stays out of the way.

## 6. Accessibility

- Use the right element: `button` for actions, `a`/`Link` for navigation, `ul` for lists, `form` with a `label` for input. Use ARIA only when HTML has no equivalent.
- Everything works with the keyboard, in a logical order, with a visible `:focus-visible` style.
- Icon-only buttons have an accessible name. Decorative images have `alt=""`.
- Announce new messages and errors with `aria-live="polite"` or `role="alert"`. Link a field error with `aria-describedby`.
- Never convey information by colour alone.
- The app's locale is `fr`: write new interface text in French unless the surrounding screen is in English or the user says otherwise.

## 7. States

Design each of these for anything that loads or sends data:

- **Loading**: keep the final layout's dimensions so nothing jumps. Mark the region `aria-busy`.
- **Empty**: say what is missing and offer the next action.
- **Error**: say what failed in plain words and offer a retry. Never show a raw error, and never lose what the user typed.
- **Sending**: prevent double submission and show progress.

## 8. Motion

- Animate only to explain a change: 150 to 250 ms, on `transform` and `opacity`.
- Respect `@media (prefers-reduced-motion: reduce)`.
- Do not add an animation library for simple transitions.

## 9. Reuse

Extend an existing component when the new need is a variant of it. Create a new one when its purpose differs. One component, one CSS Module, with class names that describe the role (`.messageList`) rather than the look (`.greyBox`).
