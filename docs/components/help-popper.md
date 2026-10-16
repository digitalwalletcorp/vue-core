#### HelpPopper

A question-mark icon that shows its contents in a tooltip while hovered or focused.
On touch devices, tapping the icon shows the tooltip and tapping again, or tapping outside, hides it.

```vue
<template>
  <label>
    Username
    <HelpPopper>Letters, numbers, and underscores only.</HelpPopper>
  </label>
</template>
```

The tooltip is shown in the browser's top layer, so it is not clipped by a parent with `overflow: hidden` and is not covered by other elements.
It is placed next to the icon in the direction given by `placement`, with an arrow pointing at the icon. When there is no room in that direction, it is shown on the opposite side, and it is moved inside the viewport if it would overflow.
It stays next to the icon when the page is scrolled or the window is resized, and hides when `Esc` is pressed.

> 💡 **Usage Notes**
> * The icon can be focused with the keyboard (`Tab`), and the tooltip is linked to it with `aria-describedby` so that screen readers read its contents.
> * Attributes such as `class` and `style` are passed directly through to the icon's `<span>` element.
> * The tooltip uses the HTML `popover` attribute. Ensure your target browsers support the Popover API.

##### 🔧 Props

| Prop        | Type        | Default   | Description |
| ----------- | ----------- | --------- | ----------- |
| `placement` | `Placement` | `'right'` | Where to show the tooltip relative to the icon. |
| `arrow`     | `boolean`   | `true`    | Adds an arrow pointing at the icon to the tooltip. |

```vue
<!-- To the right of the icon, vertically centered (default) -->
<HelpPopper>...</HelpPopper>

<!-- Below the icon, left edges aligned, without an arrow -->
<HelpPopper placement="bottom-start" :arrow="false">...</HelpPopper>
```

> 📐 **Placement Options**
> The `Placement` type is exported directly from the package for TypeScript usage.
> `Placement` specifies the side and alignment relative to the icon:
> * **Top:** 'top', 'top-start', 'top-end'
> * **Bottom:** 'bottom', 'bottom-start', 'bottom-end'
> * **Left:** 'left', 'left-start', 'left-end'
> * **Right:** 'right', 'right-start', 'right-end'

##### 📤 Events

| Event        | Payload | Description |
| ------------ | ------- | ----------- |
| `emit:open`  | -       | Emitted when the tooltip is shown. |
| `emit:close` | -       | Emitted when the tooltip is hidden. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the icon. Defaults to `SvgQuestion` from `@digitalwalletcorp/vue-svg-icons`. |
| `default` | The contents of the tooltip. |

##### 🎨 Styling

The icon's `<span>` has the `dwui-help-popper` class. The tooltip has the `dwui-help-popper-popover` class and `role="tooltip"`.
The tooltip's text and background colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-max-width-help-popper`        | `calc(100vw - 16px)`                  | Maximum width of the tooltip. |
| `--dwui-max-height-help-popper`       | `calc(100vh - 16px)`                  | Maximum height of the tooltip. Contents taller than this scroll inside it. |
| `--dwui-padding-help-popper`          | `8px 12px`                            | Padding of the tooltip. |
| `--dwui-background-help-popper`       | `Canvas`                              | Background of the tooltip. |
| `--dwui-background-help-popper-arrow` | The tooltip background                | Background of the arrow. Set it to a solid color when the tooltip background is a gradient. |
| `--dwui-color-text-help-popper`       | `CanvasText`                          | Text color of the tooltip. |
| `--dwui-border-color-help-popper`     | `#8f8f8f` (light)<br>`#6b6f76` (dark) | Border color of the tooltip and the arrow. |
| `--dwui-radius-help-popper`           | `4px`                                 | Corner radius of the tooltip. |
| `--dwui-box-shadow-help-popper`       | `0 2px 8px rgba(0, 0, 0, 0.25)`       | Shadow of the tooltip. |
| `--dwui-width-focus-ring`             | `2px`                                 | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`     | `Highlight`                           | Color of the focus ring. |
| `--dwui-offset-focus-ring`            | `2px`                                 | Offset of the focus ring. |

```css
/* Example: a gradient tooltip with a solid arrow */
:root {
  --dwui-background-help-popper: linear-gradient(#1313c7, navy);
  --dwui-background-help-popper-arrow: navy;
  --dwui-border-color-help-popper: #0e0ea5;
  --dwui-color-text-help-popper: aliceblue;
}
```
