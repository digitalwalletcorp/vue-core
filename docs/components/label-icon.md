#### LabelIcon

Displays an icon and a text label side by side, centered vertically.
Since the root element is a `<span>`, it can be safely used inside inline contexts such as `<label>` or `<a>` without breaking the layout.
A long label wraps next to the icon, and `iconAlign` sets which line the icon lines up with.

```vue
<script setup lang="ts">
import { LabelIcon } from '@digitalwalletcorp/vue-core';
import type { LabelPreset } from '@digitalwalletcorp/vue-core';
import { SvgMagnifyingGlass, SvgRoundPushpin } from '@digitalwalletcorp/vue-svg-icons';

const searchPreset: LabelPreset = { icon: SvgMagnifyingGlass, label: 'Search' };
</script>

<template>
  <!-- Display icon and label from a preset -->
  <LabelIcon :preset="searchPreset" />

  <!-- Override the label text only -->
  <LabelIcon :preset="searchPreset">DUPLICATE DETAIL</LabelIcon>

  <!-- Specify both via slots without using a preset -->
  <LabelIcon>
    <template #icon><SvgMagnifyingGlass direction="top-right" /></template>
    DUPLICATE DETAIL
  </LabelIcon>

  <!-- Keep the icon on the first line of a long note -->
  <LabelIcon icon-align="top">
    <template #icon><SvgRoundPushpin /></template>
    Bank transfers made after 3 p.m. are processed on the next business day.
  </LabelIcon>

  <!-- Shorten a long label with an ellipsis -->
  <LabelIcon label-class="truncate" style="max-width: 120px">
    <template #icon><SvgMagnifyingGlass /></template>
    customer_registration_date
  </LabelIcon>
</template>

<style>
.truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
```

##### 🔧 Props

| Prop         | Type          | Default | Description |
| ------------ | ------------- | ------- | ----------- |
| `preset`     | `LabelPreset` |         | The icon and label to display. Optional when both are given by slots. |
| `gap`        | `string`      |         | Space between the icon and the label. When omitted, the stylesheet default (`0.25em`) applies and can be overridden by your CSS. |
| `iconClass`  | `ClassValue`  |         | Class for the preset icon. For an icon given by the `#icon` slot, write the class on the slot content directly. |
| `iconStyle`  | `StyleValue`  |         | Style for the preset icon. Same as above for the `#icon` slot. |
| `labelClass` | `ClassValue`  |         | Class for the element wrapping the label. |
| `labelStyle` | `StyleValue`  |         | Style for the element wrapping the label. |
| `iconAlign`  | `'top' \| 'middle' \| 'bottom'` | `'middle'` | Which line of a wrapped label the icon lines up with: the first line (`top`), the middle of the label (`middle`), or the last line (`bottom`). |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<span>` element.

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the preset icon. |
| `default` | Replaces the preset label. The content is wrapped in a single element to ensure consistent layout and styling. |

##### 🎨 Styling

The root `<span>` has the `dwui-label-icon` class.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-gap-label-icon` | `0.25em` | Space between the icon and the label. The `gap` prop sets this variable on the element. |

##### 🎨 Label Presets

A preset pairs an icon with a label. We recommend defining all presets in a single file and passing them via `:preset`.
Defining presets with `satisfies` gives you full type safety—typos like `labelPresets.serch` will be caught instantly as type errors.

```ts
// label-presets.ts (in your application)
import type { LabelPreset } from '@digitalwalletcorp/vue-core';
import { SvgCrossMark, SvgDownload, SvgMagnifyingGlass } from '@digitalwalletcorp/vue-svg-icons';
// t() is the translate function of your i18n library

export const labelPresets = {
  search: {
    icon: SvgMagnifyingGlass,
    label: () => t('button.search')
  },
  download: {
    icon: SvgDownload,
    iconProps: { size: 16 },
    label: () => t('button.download')
  },
  close: {
    icon: SvgCrossMark,
    label: 'Close'
  }
} satisfies Record<string, LabelPreset>;
```

| Property    | Type                       | Default | Description |
| ----------- | -------------------------- | ------- | ----------- |
| `icon`      | `Component`                |         | The icon component. |
| `iconProps` | `Record<string, unknown>`  |         | Props passed to the icon component. |
| `label`     | `LabelText`                |         | The label. [`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) is `string \| (() => string)`. A function is called each time the label is rendered, so it follows a change of the language. |
