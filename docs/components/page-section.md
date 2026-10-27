#### PageSection

A section of a page with a heading.

```vue
<template>
  <!-- Heading with the default icon (a diamond) -->
  <PageSection :title="$t('report.summary')">
    ...
  </PageSection>

  <!-- Preset icon with a variant and a color -->
  <PageSection title="Revenue" icon="circle" icon-variant="small" icon-color="#f09536">
    ...
  </PageSection>

  <!-- Any other icon -->
  <PageSection title="Settings">
    <template #icon><SvgGear /></template>
    ...
  </PageSection>
</template>
```

##### 🔧 Props

| Prop          | Type                             | Default     | Description |
| ------------- | -------------------------------- | ----------- | ----------- |
| `title`       | `string`                         |             | The heading text. The heading is not rendered when omitted. |
| `icon`        | `'diamond' \| 'circle' \| 'square' \| 'pushpin' \| 'round-pushpin'` | `'diamond'` | The icon before the heading. Use the `#icon` slot for any other icon. |
| `iconVariant` | `'large' \| 'medium' \| 'small'` |             | The size of `diamond`, `circle` and `square`. The icon's default (`large`) applies when omitted. |
| `iconColor`   | `string`                         | `#1a44b6` (diamond)<br>`#e78b2f` (circle)<br>`#d13a2b` (square) | The color of `diamond`, `circle` and `square`. |
| `titleClass`  | `ClassValue`                     |             | Class for the heading. |
| `titleStyle`  | `StyleValue`                     |             | Style for the heading. |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<section>` element.

##### 🧩 Slots

| Slot      | Description                           |
| --------- | ------------------------------------- |
| `icon`    | Replaces the icon selected by `icon`. |
| `default` | The contents.                         |

##### 🎨 Styling

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-font-size-page-section`       | `inherit` | Font size of the section. |
| `--dwui-font-size-page-section-title` | `1.17em` | Font size of the heading. |
