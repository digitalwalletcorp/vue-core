#### HighlightText

Shows a text with every part that matches a word highlighted in a `<mark>` element.

```vue
<template>
  <!-- Highlight the search word in the results -->
  <HighlightText :text="item.name" :word="keyword" />

  <!-- Ignore case -->
  <HighlightText :text="item.name" :word="keyword" ignore-case />
</template>
```

##### 🔧 Props

| Prop         | Type             | Default | Description |
| ------------ | ---------------- | ------- | ----------- |
| `text`       | `string \| null` |         | The text to show. `null` and `undefined` are treated as an empty string. |
| `word`       | `string \| null` |         | The word to highlight. Regular expression symbols are matched as plain characters. When it is empty, the text is shown as it is. |
| `ignoreCase` | `boolean`        | `false` | If `true`, ignores case when matching. |

##### 🎨 Styling

The root `<span>` has the `dwui-highlight-text` class.

| CSS variable                  | Default    | Description |
| ----------------------------- | ---------- | ----------- |
| `--dwui-background-highlight` | `Mark`     | Background of the highlighted parts. |
| `--dwui-color-text-highlight` | `MarkText` | Text color of the highlighted parts. |
