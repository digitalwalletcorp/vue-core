#### HelpButton

A question-mark button that shows its contents in a popover next to the button.
Clicking the button opens the popover. Clicking the button again, clicking outside, or pressing `Esc` closes it.

```vue
<template>
  <label>
    Keywords
    <HelpButton label="About keywords">
      <p>Separate keywords with spaces.</p>
      <p>Prefix a keyword with <code>-</code> to exclude it.</p>
    </HelpButton>
  </label>
</template>
```

The popover is shown in the browser's top layer, so it is not clipped by a parent with `overflow: hidden` and is not covered by other elements.
It is placed next to the button in the direction given by `placement`. When there is no room in that direction, it is shown on the opposite side, and it is moved inside the viewport if it would overflow.
It stays next to the button when the page is scrolled or the window is resized.

> 💡 **Usage Notes**
> * The button has `type="button"`, so it never submits a form.
> * Attributes such as `class`, `style`, and `disabled` are passed directly through to the `<button>` element.
> * The popover uses the HTML `popover` attribute. Ensure your target browsers support the Popover API.

##### 🔧 Props

| Prop        | Type        | Default          | Description |
| ----------- | ----------- | ---------------- | ----------- |
| `placement` | `PopoverPlacement` | `'bottom-start'` | Where to show the popover relative to the button. |
| `arrow`     | `boolean`          | `false`          | Adds an arrow pointing at the button to the popover. |
| `label`     | `LabelText`        | `'Help'`         | The accessible name of the button. Translated by `dwui.help-button.help`. An `aria-label` attribute takes precedence. |

```vue
<!-- Below the button, left edges aligned (default) -->
<HelpButton>...</HelpButton>

<!-- To the right of the button, vertically centered -->
<HelpButton placement="right">...</HelpButton>

<!-- Above the button, right edges aligned -->
<HelpButton placement="top-end">...</HelpButton>

<!-- With an arrow pointing at the button -->
<HelpButton arrow>...</HelpButton>
```

> 📐 **Placement Options**
> The `PopoverPlacement` type is exported directly from the package for TypeScript usage.
> `PopoverPlacement` specifies the side and alignment relative to the button:
> * **Top:** 'top', 'top-start', 'top-end'
> * **Bottom:** 'bottom', 'bottom-start', 'bottom-end'
> * **Left:** 'left', 'left-start', 'left-end'
> * **Right:** 'right', 'right-start', 'right-end'

##### 📤 Events

| Event        | Payload | Description |
| ------------ | ------- | ----------- |
| `emit:open`  | -       | Emitted when the popover is shown. |
| `emit:close` | -       | Emitted when the popover is hidden. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the icon. Defaults to `SvgQuestion` from `@digitalwalletcorp/vue-svg-icons`. |
| `default` | The contents of the popover. |

##### 🎨 Styling

The `<button>` has the `dwui-help-button` class. It has no border and no background, so it blends into the text next to it.
The popover has the `dwui-help-button-popover` class. The popover's text and background colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-background-help-button-hover`         | `rgba(0, 0, 0, 0.08)` (light)<br>`rgba(255, 255, 255, 0.12)` (dark) | Background of the button when hovered. |
| `--dwui-max-width-help-button-popover`        | `calc(100vw - 16px)`                                                | Maximum width of the popover. |
| `--dwui-max-height-help-button-popover`       | `calc(100vh - 16px)`                                                | Maximum height of the popover. Contents taller than this scroll inside it. |
| `--dwui-padding-help-button-popover`          | `0.67em 1em`                                                        | Padding of the popover. |
| `--dwui-background-help-button-popover`       | `Canvas`                                                            | Background of the popover. |
| `--dwui-background-help-button-popover-arrow` | The popover background                                              | Background of the arrow. Set it to a solid color when the popover background is a gradient. |
| `--dwui-color-text-help-button-popover`       | `CanvasText`                                                        | Text color of the popover. |
| `--dwui-border-color-help-button-popover`     | `#8f8f8f` (light)<br>`#6b6f76` (dark)                               | Border color of the popover and the arrow. |
| `--dwui-radius-help-button-popover`           | `4px`                                                               | Corner radius of the popover. |
| `--dwui-box-shadow-help-button-popover`       | `0 2px 8px rgba(0, 0, 0, 0.25)`                                     | Shadow of the popover. |
| `--dwui-outline-width-focus-ring`             | `2px`                                                               | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`             | `Highlight`                                                         | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`            | `2px`                                                               | Offset of the focus ring. |
