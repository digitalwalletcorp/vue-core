#### WarningPopper

A warning icon that shows its contents in a tooltip while hovered or focused.
On touch devices, tapping the icon shows the tooltip and tapping again, or tapping outside, hides it.

```vue
<template>
  <button type="button" @click="onClickSearch">Search</button>
  <WarningPopper>A wide date range may take a long time to search.</WarningPopper>
</template>
```

The tooltip is shown in the browser's top layer, so it is not clipped by a parent with `overflow: hidden` and is not covered by other elements.
It is placed next to the icon in the direction given by `placement`, with an arrow pointing at the icon. When there is no room in that direction, it is shown on the opposite side, and it is moved inside the viewport if it would overflow.
It hides when the page is scrolled, the window is resized, or `Esc` is pressed.

> 💡 **Usage Notes**
> * The icon can be focused with the keyboard (`Tab`), and the tooltip is linked to it with `aria-describedby` so that screen readers read its contents.
> * Attributes such as `class` and `style` are passed directly through to the icon's `<span>` element.
> * The tooltip uses the HTML `popover` attribute. Ensure your target browsers support the Popover API.

##### 🔧 Props

| Prop        | Type        | Description |
| ----------- | ----------- | ----------- |
| `placement` | `Placement` | Where to show the tooltip relative to the icon. Defaults to `right`. |
| `arrow`     | `boolean`   | Adds an arrow pointing at the icon to the tooltip. Defaults to `true`. |

```vue
<!-- To the right of the icon, vertically centered (default) -->
<WarningPopper>...</WarningPopper>

<!-- Above the icon, without an arrow -->
<WarningPopper placement="top" :arrow="false">...</WarningPopper>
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
| `open`  | -       | Emitted when the tooltip is shown. |
| `close` | -       | Emitted when the tooltip is hidden. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the icon. Defaults to `SvgWarningSign` from `@digitalwalletcorp/vue-svg-icons`. |
| `default` | The contents of the tooltip. |

##### 🎨 Styling

The icon's `<span>` has the `dwui-warning-popper` class. The tooltip has the `dwui-warning-popper-popover` class and `role="tooltip"`.
The tooltip's text and background colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Description               | Default     |
| ------------------- | ------------------------- | ----------- |
| `--dwui-max-width-warning-popper`          | Maximum width of the tooltip.          | `calc(100vw - 16px)`                  |
| `--dwui-max-height-warning-popper`         | Maximum height of the tooltip. Contents taller than this scroll inside it. | `calc(100vh - 16px)` |
| `--dwui-padding-warning-popper`            | Padding of the tooltip.                | `8px 12px`                            |
| `--dwui-background-warning-popper`         | Background of the tooltip.             | `Canvas`                              |
| `--dwui-background-warning-popper-arrow`   | Background of the arrow. Set it to a solid color when the tooltip background is a gradient. | The tooltip background |
| `--dwui-color-text-warning-popper`         | Text color of the tooltip.             | `CanvasText`                          |
| `--dwui-border-color-warning-popper`       | Border color of the tooltip and the arrow. | `#8f8f8f` (light)<br>`#6b6f76` (dark) |
| `--dwui-radius-warning-popper`             | Corner radius of the tooltip.          | `4px`                                 |
| `--dwui-box-shadow-warning-popper`         | Shadow of the tooltip.                 | `0 2px 8px rgba(0, 0, 0, 0.25)`       |
| `--dwui-width-focus-ring`               | Width of the focus ring.               | `2px`                                 |
| `--dwui-outline-color-focus-ring`       | Color of the focus ring.               | `Highlight`                           |
| `--dwui-offset-focus-ring`              | Offset of the focus ring.              | `2px`                                 |

```css
/* Example: a colored tooltip */
:root {
  --dwui-background-warning-popper: #fff4e5;
  --dwui-border-color-warning-popper: #e0a800;
  --dwui-color-text-warning-popper: #5c4400;
}
```
