#### HelpButton

A question-mark button that shows its contents in a popover next to the button.
Clicking the button opens the popover. Clicking the button again, clicking outside, or pressing `Esc` closes it.

```vue
<template>
  <label>
    Keywords
    <HelpButton aria-label="About keywords">
      <p>Separate keywords with spaces.</p>
      <p>Prefix a keyword with <code>-</code> to exclude it.</p>
    </HelpButton>
  </label>
</template>
```

The popover is shown in the browser's top layer, so it is not clipped by a parent with `overflow: hidden` and is not covered by other elements.
It is placed next to the button in the direction given by `placement`. When there is no room in that direction, it is shown on the opposite side, and it is moved inside the viewport if it would overflow.
It closes when the page is scrolled or the window is resized.

> 💡 **Usage Notes**
> * The button has `type="button"`, so it never submits a form.
> * Attributes such as `class`, `style`, `aria-label`, and `disabled` are passed directly through to the `<button>` element. The button has no text, so Providing an `aria-label` is strongly recommended.
> * The popover uses the HTML `popover` attribute. Ensure your target browsers support the Popover API.

##### 🔧 Props

| Prop        | Type        | Description |
| ----------- | ----------- | ----------- |
| `placement` | `Placement` | Where to show the popover relative to the button. Defaults to `bottom-start`. |
| `arrow`     | `boolean`   | Adds an arrow pointing at the button to the popover. Defaults to `false`. |

```vue
<!-- Below the button, left edges aligned (default) -->
<HelpButton aria-label="Help">...</HelpButton>

<!-- To the right of the button, vertically centered -->
<HelpButton placement="right" aria-label="Help">...</HelpButton>

<!-- Above the button, right edges aligned -->
<HelpButton placement="top-end" aria-label="Help">...</HelpButton>

<!-- With an arrow pointing at the button -->
<HelpButton arrow aria-label="Help">...</HelpButton>
```

> 📐 **Placement Options**
> The `Placement` type is exported directly from the package for TypeScript usage.
> `Placement` specifies the side and alignment relative to the button:
> * **Top:** 'top', 'top-start', 'top-end'
> * **Bottom:** 'bottom', 'bottom-start', 'bottom-end'
> * **Left:** 'left', 'left-start', 'left-end'
> * **Right:** 'right', 'right-start', 'right-end'

##### 📤 Events

| Event   | Payload | Description |
| ------- | ------- | ----------- |
| `open`  | -       | Emitted when the popover is shown. |
| `close` | -       | Emitted when the popover is hidden. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the icon. Defaults to `SvgQuestion` from `@digitalwalletcorp/vue-svg-icons`. |
| `default` | The contents of the popover. |

##### 🎨 Styling

The `<button>` has the `dwui-help-button` class. It has no border and no background, so it blends into the text next to it.
The popover has the `dwui-help-button-popover` class. The popover's text and background colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Description               | Default     |
| ------------------- | ------------------------- | ----------- |
| `--dwui-background-help-button-hover`         | Background of the button when hovered. | `rgba(0, 0, 0, 0.08)` (light)<br>`rgba(255, 255, 255, 0.12)` (dark) |
| `--dwui-max-width-help-button-popover`        | Maximum width of the popover.          | `calc(100vw - 16px)`                                                |
| `--dwui-max-height-help-button-popover`       | Maximum height of the popover. Contents taller than this scroll inside it. | `calc(100vh - 16px)`            |
| `--dwui-padding-help-button-popover`          | Padding of the popover.                | `8px 12px`                                                          |
| `--dwui-background-help-button-popover`       | Background of the popover.             | `Canvas`                                                            |
| `--dwui-background-help-button-popover-arrow` | Background of the arrow. Set it to a solid color when the popover background is a gradient. | The popover background |
| `--dwui-color-text-help-button-popover`       | Text color of the popover.             | `CanvasText`                                                        |
| `--dwui-border-color-help-button-popover`     | Border color of the popover and the arrow. | `#8f8f8f` (light)<br>`#6b6f76` (dark)                           |
| `--dwui-radius-help-button-popover`           | Corner radius of the popover.          | `4px`                                                               |
| `--dwui-box-shadow-help-button-popover`       | Shadow of the popover.                 | `0 2px 8px rgba(0, 0, 0, 0.25)`                                     |
| `--dwui-width-focus-ring`                     | Width of the focus ring.               | `2px`                                                               |
| `--dwui-outline-color-focus-ring`             | Color of the focus ring.               | `Highlight`                                                         |
| `--dwui-offset-focus-ring`                    | Offset of the focus ring.              | `2px`                                                               |
