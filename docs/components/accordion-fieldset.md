#### AccordionFieldset

A `<fieldset>` whose contents can be collapsed and expanded with a toggle button in the legend.
The component automatically adapts to content size changes, for example, when it is revealed inside a hidden tab.
Content shorter than the collapsed height will not be shrunk.

```vue
<template>
  <!-- Legend as text -->
  <AccordionFieldset legend="Search conditions">
    ...
  </AccordionFieldset>

  <!-- Legend with an icon -->
  <AccordionFieldset legend="Search conditions" :initial-expand="true">
    <template #icon><SvgMagnifyingGlass direction="top-right" /></template>
    ...
  </AccordionFieldset>

  <!-- Legend containing markup -->
  <AccordionFieldset>
    <template #legend>Latest <strong>10</strong> Jobs</template>
    ...
  </AccordionFieldset>
</template>
```

##### 🔧 Props

| Prop            | Type      | Default | Description |
| --------------- | --------- | ------- | ----------- |
| `legend`        | `string`  |         | The legend text. It is rendered as plain text. Use the `#legend` slot for markup. |
| `disabled`      | `boolean` |         | Disables the form controls in the contents. The toggle in the legend stays usable, so the contents can still be expanded and read. |
| `initialExpand` | `boolean` | `false` | Shows the contents expanded at first. |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<fieldset>` element.

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | An icon shown before the legend. |
| `legend`  | Replaces the `legend` prop. |
| `default` | The contents. |

##### 🎨 Styling

The `<legend>` has the `dwui-accordion-legend` class.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-outline-width-focus-ring`  | `2px`       | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`  | `Highlight` | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring` | `2px`       | Offset of the focus ring. |
