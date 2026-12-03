#### AccordionSection

An area whose contents can be collapsed and expanded with a toggle button below them.
When the contents are lower than the collapsed height, the toggle is not shown.
The height is measured again whenever the size of the contents changes (e.g., when a hidden tab containing it is shown), so you do not need to tell the component when to re-measure.

```vue
<script setup lang="ts">
import { AccordionSection } from '@digitalwalletcorp/vue-core';
import type { LabelPreset } from '@digitalwalletcorp/vue-core';
import { SvgTriangleButton } from '@digitalwalletcorp/vue-svg-icons';

const expandPreset: LabelPreset = { icon: SvgTriangleButton, iconProps: { direction: 'down' }, label: 'More' };
const collapsePreset: LabelPreset = { icon: SvgTriangleButton, iconProps: { direction: 'up' }, label: 'Less' };
const longText = 'Lorem ipsum dolor sit amet, ...';
</script>

<template>
  <!-- Default toggle (a triangle) -->
  <AccordionSection>
    {{ longText }}
  </AccordionSection>

  <!-- Toggle with an icon and a label from presets -->
  <AccordionSection :expand-preset="expandPreset" :collapse-preset="collapsePreset">
    {{ longText }}
  </AccordionSection>

  <!-- Toggle with labels only -->
  <AccordionSection expand-label="More" collapse-label="Less">
    {{ longText }}
  </AccordionSection>

  <!-- Toggle with icons only -->
  <AccordionSection>
    <template #expand-icon><SvgTriangleButton direction="down" /></template>
    <template #collapse-icon><SvgTriangleButton direction="up" /></template>
    {{ longText }}
  </AccordionSection>
</template>
```

##### 🔧 Props

| Prop            | Type          | Default | Description |
| --------------- | ------------- | ------- | ----------- |
| `disabled`       | `boolean`     |         | Disables the toggle. The toggle remains usable inside a disabled `<fieldset>` unless this prop is set to true. |
| `initialExpand`  | `boolean`     | `false` | Shows the contents expanded at first. Used when `expanded` is not bound. |
| `expanded`       | `boolean`     |         | The expanded state. Bind it with `v-model:expanded` to expand or collapse the contents from the parent. |
| `noGradient`     | `boolean`     |         | Does not fade the bottom of the collapsed contents. |
| `expandLabel`    | `LabelText`   |         | The label of the toggle while collapsed. |
| `collapseLabel`  | `LabelText`   |         | The label of the toggle while expanded. |
| `expandPreset`   | `LabelPreset` |         | The icon and label of the toggle while collapsed. |
| `collapsePreset` | `LabelPreset` |         | The icon and label of the toggle while expanded. |

> 💡 **Toggle contents**
> * The icon and the label are chosen separately. For each, the slot (icon) or the label prop (label) takes precedence over the preset.
> * The default triangle is shown only when neither an icon nor a label is given.
> * For presets, see [Label Presets](./label-icon.md#label-presets).

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root element.

##### 📤 Events

| Event             | Payload             | Description |
| ----------------- | ------------------- | ----------- |
| `update:expanded` | `expanded: boolean` | Emitted when the toggle is clicked (used by `v-model`). |

> ⚠️ When you pass `expanded`, bind it with `v-model`. The state is owned by the parent, so a one-way binding (`:expanded` without updating the value) keeps the toggle from working.

##### 🧩 Slots

| Slot         | Description                                                                 |
| ------------ | --------------------------------------------------------------------------- |
| `expand-icon`   | The icon of the toggle while collapsed. Takes precedence over `expandPreset`. |
| `collapse-icon` | The icon of the toggle while expanded. Takes precedence over `collapsePreset`. |
| `default`       | The contents. |

##### 🎨 Styling

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-color-accordion-section-fade` | `Canvas`    | The color the bottom of the collapsed contents fades into. Set it to the background color behind the component. |
| `--dwui-background-accordion-section-toggle` | `rgba(128, 128, 128, 0.5)` | Background of the toggle button. |
| `--dwui-outline-width-focus-ring`     | `2px`       | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`     | `Highlight` | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`    | `2px`       | Offset of the focus ring. |
