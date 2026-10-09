#### LabelButton

Renders a button containing an icon and a text label.

```vue
<template>
  <LabelButton
    class="btn"
    type="button"
    :preset="labelPresets.search"
    @click="onClickSearch"
  />
</template>
```

> 💡 **Usage Notes**
> * Attributes such as `class`, `style`, `@click`, and `disabled` are passed directly through to the `<button>` element.
> * To prevent unexpected form submissions inside a `<form>`, specify `type="button"` explicitly as you would with a standard `<button>`.

##### 🔧 Props

| Prop         | Type          | Description |
| ------------ | ------------- | ----------- |
| `preset`     | `LabelPreset` | The icon and label to display. Optional when both are given by slots. |
| `gap`        | `string`      | Space between the icon and the label. When omitted, the stylesheet default (`0.25em`) applies and can be overridden by your CSS. |
| `iconClass`  | `ClassValue`  | Class for the preset icon. For an icon given by the `#icon` slot, write the class on the slot content directly. |
| `iconStyle`  | `StyleValue`  | Style for the preset icon. Same as above for the `#icon` slot. |
| `labelClass` | `ClassValue`  | Class for the element wrapping the label. |
| `labelStyle` | `StyleValue`  | Style for the element wrapping the label. |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<button>` element.

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the preset icon. |
| `default` | Replaces the preset label. The content is wrapped in a single element, so mixed content such as `foo <b>bar</b>` stays together. |

##### 🎨 Styling

The root `<button>` has the `dwui-label-button` class.

| CSS variable        | Description               | Default     |
| ------------------- | ------------------------- | ----------- |
| `--dwui-background-label-button`        | Background of the button.              | `#f4f4f4` (light)<br>`#3a3c40` (dark) |
| `--dwui-background-label-button-hover`  | Background of the button when hovered. | `#e6e6e6` (light)<br>`#474a50` (dark) |
| `--dwui-background-label-button-active` | Background of the button when active.  | `#d6d6d6` (light)<br>`#2f3135` (dark) |
| `--dwui-border-color-label-button`      | Border color of the button.            | `#8f8f8f` (light)<br>`#6b6f76` (dark) |
| `--dwui-color-text-label-button`        | Text color of the button.              | `#1a1a1a` (light)<br>`#e6e6e6` (dark) |
| `--dwui-width-focus-ring`               | Width of the focus ring.               | `2px`                                 |
| `--dwui-outline-color-focus-ring`       | Color of the focus ring.               | `Highlight`                           |
| `--dwui-offset-focus-ring`              | Offset of the focus ring.              | `2px`                                 |

For presets, see [Label Presets](./label-icon.md#label-presets).
