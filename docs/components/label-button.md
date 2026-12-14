#### LabelButton

Renders a button containing an icon and a text label.

```vue
<script setup lang="ts">
import { LabelButton } from '@digitalwalletcorp/vue-core';
import type { LabelPreset } from '@digitalwalletcorp/vue-core';
import { SvgMagnifyingGlass } from '@digitalwalletcorp/vue-svg-icons';

const searchPreset: LabelPreset = { icon: SvgMagnifyingGlass, label: 'Search' };

const onClickSearch = () => {
  // ...
};
</script>

<template>
  <LabelButton
    class="btn"
    :preset="searchPreset"
    @click="onClickSearch"
  />
</template>
```

> 💡 **Usage Notes**
> * Attributes such as `class`, `style`, `@click`, and `disabled` are passed directly through to the `<button>` element.
> * The button has `type="button"`, so it never submits a form. Pass `type="submit"` to use it as the submit button of a form.

##### 🔧 Props

| Prop         | Type          | Default | Description |
| ------------ | ------------- | ------- | ----------- |
| `preset`     | `LabelPreset` |         | The icon and label to display. Optional when both are given by slots. |
| `gap`        | `string`      |         | Space between the icon and the label. When omitted, the stylesheet default (`0.25em`) applies and can be overridden by your CSS. |
| `iconClass`  | `ClassValue`  |         | Class for the preset icon. For an icon given by the `#icon` slot, write the class on the slot content directly. |
| `iconStyle`  | `StyleValue`  |         | Style for the preset icon. Same as above for the `#icon` slot. |
| `labelClass` | `ClassValue`  |         | Class for the element wrapping the label. |
| `labelStyle` | `StyleValue`  |         | Style for the element wrapping the label. |
| `iconAlign`  | `'top' \| 'middle' \| 'bottom'` | `'middle'` | Which line of a wrapped label the icon lines up with. See [LabelIcon](./label-icon.md). |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<button>` element.

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the preset icon. |
| `default` | Replaces the preset label. The content is wrapped in a single element to ensure consistent layout and styling. |

##### 🎨 Styling

The root `<button>` has the `dwui-label-button` class.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-background-label-button`        | `#f4f4f4` (light)<br>`#3a3c40` (dark) | Background of the button. |
| `--dwui-background-label-button-hover`  | `#e6e6e6` (light)<br>`#474a50` (dark) | Background of the button when hovered. |
| `--dwui-background-label-button-active` | `#d6d6d6` (light)<br>`#2f3135` (dark) | Background of the button when active. |
| `--dwui-border-color-label-button`      | `#8f8f8f` (light)<br>`#6b6f76` (dark) | Border color of the button. |
| `--dwui-color-text-label-button`        | `#1a1a1a` (light)<br>`#e6e6e6` (dark) | Text color of the button. |
| `--dwui-outline-width-focus-ring`       | `2px`                                 | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`       | `Highlight`                           | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`      | `2px`                                 | Offset of the focus ring. |

For presets, see [Label Presets](./label-icon.md#label-presets).
