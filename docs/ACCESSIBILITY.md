# Accessibility contract for shared UI

Accessibility is part of a component's behavior, not a final visual audit. New or changed shared
components should meet this checklist and have an interaction regression where the behavior can be
automated.

## Required component behavior

- **Name and role:** every control has an accessible name; use native HTML semantics where possible.
  Labels must be visible for form fields and programmatically associated. `aria-label` is appropriate
  for icon-only controls, not a substitute for visible form labels.
- **Keyboard parity:** every pointer action has a keyboard equivalent. Follow native interaction
  conventions (Tab/Shift+Tab, Enter/Space, arrow keys, Home/End, Escape) and avoid positive `tabIndex`.
- **Focus management:** dialogs move focus inside on open, keep Tab navigation inside, close on
  Escape when they own the top layer, and return focus to the opener. Focus indicators must remain
  visible. Page-level navigation includes a skip link to `<main>`.
- **State and relationships:** selected/expanded/invalid states are exposed with the corresponding
  ARIA state. `aria-controls` must reference a real element. Use tabs only when tabs actually control
  associated tab panels; use radio-group semantics for mutually exclusive filters/segmented controls.
- **Feedback:** validation errors are visible, associated with their field, and announced; async or
  stateful outcomes use an appropriate live region. Empty states explain what happened and offer a
  recovery path.
- **Motion and contrast:** every animation and transition a component ships must collapse under the
  opt-in classes — `.dawnform-reduce-motion` and the CSS-only `.dawnform-respect-reduced-motion`
  (the demo applies the first from `prefers-reduced-motion`; see
  [`COMPONENTS.md`](./COMPONENTS.md#motion)). A loop or a slide that survives both is a defect.
  Do not rely on color alone. Meet the contrast checks in `npm run qa` across every skin and theme.

## Component-specific contracts

| Component/pattern | Contract |
| --- | --- |
| `Sheet` | Dialog has an accessible title; initial focus enters the sheet; Tab and Shift+Tab wrap; Escape closes the topmost sheet; close restores focus; nested sheets preserve stack/scroll-lock behavior. |
| `Segmented` | `radiogroup` has an `ariaLabel`; exactly the selected radio has `aria-checked="true"` and `tabIndex=0`; arrow keys and Home/End move focus and selection. |
| `Field` | Visible label is associated with the control via supplied `id`; apply the render-prop attributes to the actual input. Description and error IDs are combined in `aria-describedby`; invalid and required state is reflected on the control. |
| `Notice` | Persistent routine feedback uses `role="status"`/polite; urgent danger feedback uses `role="alert"`/assertive. Avoid repeated announcements for static content. |
| `WorkspaceLayout` | Header/main landmarks are semantic; provide a useful label for sidebar navigation and consumer-owned mobile navigation. |
| `CommandMenu` | Consumer commands appear as labelled listbox options in named groups; arrow keys and Enter operate the active option, Escape closes, and focus returns to the opener. Keep command ids unique within the menu. |
| Command palette | Named modal dialog; input is a combobox; listbox options expose active descendant/selection; Escape closes and focus returns to the opener; no-results state is announced. |
| Menus and dropdowns | Trigger has a name; open/close and item selection work with keyboard; selected items expose their checked/selected state. |
| DataGrid | Headers expose sort state; the table scroll region is keyboard reachable and describes its horizontal-scroll cue; row selection/state is exposed; consumer cells/actions and empty states remain accessible. |
| Loading placeholders (`Skeleton`, `SkeletonText`) | Shapes are `aria-hidden` decoration; the region that owns the data carries `role="status"` with a readable message (an `sr-only` span is enough). Never place a placeholder over content that is already available. |
| Kanban board (demo `/tracker`) | Cards move between columns by pointer drag **and** by labelled buttons, so the board is operable without a drag gesture; each move is written to a polite live region. Phone widths stack the columns, so the buttons are the only cross-column path there. |

## Verification

```bash
npm run qa       # axe + route/ARIA/behavior checks in jsdom
npm run test:e2e # real-browser focus, keyboard, and viewport regressions
```

The browser suite explicitly checks Sheet focus containment/restoration, Segmented radio keyboard
behavior, kanban moves (keyboard and drag), and that the OS reduced-motion preference toggles the
`.dawnform-reduce-motion` class and collapses computed transition durations. When those contracts change, update the browser assertions alongside the component. For
changes that alter visual focus, contrast, responsive geometry, or motion, include a short manual
keyboard/reduced-motion check in the PR description as jsdom cannot measure rendered layout or
assistive-technology output.
