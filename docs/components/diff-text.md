#### DiffText

Compares two strings character by character and shows the added, removed and unchanged characters in different colors.

```vue
<template>
  <!-- Compare the registered address with the entered one -->
  <DiffText :before="registered.address" :after="form.address" />

  <!-- Ignore case -->
  <DiffText :before="ocr.name" :after="form.name" ignore-case />
</template>
```

##### 🔧 Props

| Prop         | Type             | Default | Description |
| ------------ | ---------------- | ------- | ----------- |
| `before`     | `string \| null` |         | The original string. `null` and `undefined` are treated as an empty string. |
| `after`      | `string \| null` |         | The string to compare with `before`. Characters only in `after` are shown as added, and characters only in `before` as removed. |
| `ignoreCase` | `boolean`        | `false` | If `true`, ignores case when comparing. |

##### 🎨 Styling

The root `<span>` has the `dwui-diff-text` class. Each part is a `<span>` with the `dwui-diff-text-added`, `dwui-diff-text-removed` or `dwui-diff-text-same` class.

| CSS variable                     | Default                                            | Description |
| -------------------------------- | -------------------------------------------------- | ----------- |
| `--dwui-color-text-diff-added`   | `#006400` (light)<br>`rgb(121, 227, 121)` (dark)   | Text color of added characters. |
| `--dwui-color-text-diff-removed` | `#ff0000` (light)<br>`rgb(222, 109, 109)` (dark)   | Text color of removed characters. |
| `--dwui-color-text-diff-same`    | `#838383` (light)<br>`#808080` (dark)              | Text color of unchanged characters. |
