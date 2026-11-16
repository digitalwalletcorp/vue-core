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
| `legend`        | `LabelText` |         | The legend text. It is rendered as plain text. Use the `#legend` slot for markup. |
| `disabled`      | `boolean` |         | Disables the form controls in the contents. The toggle in the legend stays usable, so the contents can still be expanded and read. The toggle also stays usable when the component is inside another disabled `<fieldset>`. |
| `initialExpand` | `boolean` | `false` | Shows the contents expanded at first. Used when `expanded` is not bound. |
| `expanded`      | `boolean` |         | The expanded state. Bind it with `v-model:expanded` to expand or collapse the contents from the parent. |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<fieldset>` element.

##### 📤 Events

| Event             | Payload             | Description |
| ----------------- | ------------------- | ----------- |
| `update:expanded` | `expanded: boolean` | Emitted when the toggle is clicked (used by `v-model`). |

> ⚠️ When you pass `expanded`, bind it with `v-model`. The state is owned by the parent, so a one-way binding (`:expanded` without updating the value) keeps the toggle from working.

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `icon`    | An icon shown before the legend. |
| `legend`  | Replaces the `legend` prop. |
| `default` | The contents. |

##### 🎨 Styling

The root `<fieldset>` has the `dwui-accordion-fieldset` class.
It does not set a border, so the browser's default fieldset border applies unless you style it.
The `<legend>` has the `dwui-accordion-legend` class.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-outline-width-focus-ring`  | `2px`       | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`  | `Highlight` | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring` | `2px`       | Offset of the focus ring. |
