#### PageTitle

The title bar of a page. The contents of the default slot are shown on its right side.

```vue
<template>
  <!-- Title only -->
  <PageTitle :title="$t('dashboard.title')" />

  <!-- Title with an icon -->
  <PageTitle title="Broadcast">
    <template #icon><SvgEMail /></template>
  </PageTitle>

  <!-- Contents on the right side -->
  <PageTitle :title="$t('report.title')" style="width: 1000px;">
    <LastUpdate />
  </PageTitle>
</template>
```

##### 🔧 Props

| Prop    | Type     | Default | Description |
| ------- | -------- | ------- | ----------- |
| `title` | `LabelText` |         | The title text. Required. |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root `<section>` element. Use `style` to change the width of one title bar.

##### 🧩 Slots

| Slot      | Description                               |
| --------- | ----------------------------------------- |
| `icon`    | An icon shown before the title.           |
| `default` | Shown on the right side of the title bar. |

##### 🎨 Styling

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-background-page-title`  | `linear-gradient(#323232 0%, rgb(32, 32, 31) 25%, rgb(32, 32, 31) 75%, #323232 100%)` (light)<br>`linear-gradient(#3c3f45 0%, #2b2d31 25%, #2b2d31 75%, #3c3f45 100%)` (dark) | Background. |
| `--dwui-color-text-page-title`  | `rgb(220, 220, 220)`                                                                                                                                                          | Text color. |
| `--dwui-width-page-title`       | `auto`                                                                                                                                                                        | Width. |
| `--dwui-font-size-page-title`   | `1.17em`                                                                                                                                                                      | Font size. |
| `--dwui-font-weight-page-title` | `normal`                                                                                                                                                                      | Font weight. |
