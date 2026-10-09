#### TabGroup / TabContent

`TabGroup` switches between the `TabContent` components placed inside it with tab headers.
All `TabContent` components are rendered at once and only the selected one is shown, so each keeps its state while hidden.

> ⚠️ Place each `TabContent` directly inside `TabGroup` (or render them with `v-for` directly inside it). `TabGroup` builds the headers from its direct children, so a `TabContent` wrapped in another component is not recognized.

```vue
<template>
  <TabGroup v-model:selected-tab-label-id="selectedTab">
    <!-- Optional: replaces the default loading indicator -->
    <template #loading><SvgHourglass size="48px" /></template>

    <!-- Header with an icon -->
    <TabContent label-id="basic" description="Basic">
      <template #icon><SvgBustInSilhouette /></template>
      <BasicTab />
    </TabContent>

    <!-- Receive the slot props to load data when the tab is selected -->
    <TabContent
      v-slot="{ activated, setLoading }"
      label-id="history"
      description="History"
      :status="hasError ? 'error' : undefined"
    >
      <HistoryTab :activated="activated" :set-loading="setLoading" />
    </TabContent>
  </TabGroup>
</template>
```

```ts
// HistoryTab.vue: load data each time the tab is selected
const props = defineProps<{ activated: boolean; setLoading: (loading: boolean) => void }>();
watch(() => props.activated, async (activated) => {
  if (activated) {
    props.setLoading(true);
    try {
      await fetchHistory();
    } finally {
      props.setLoading(false);
    }
  }
});
```

##### 🔧 Props (TabGroup)

| Prop                 | Type         | Description                                                                                                                                                                              |
| -------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selectedTabLabelId` | `string`     | The `labelId` of the selected tab. Bind it with `v-model:selected-tab-label-id`. The first tab is selected when omitted.                                                                 |
| `selectFirstEnabled` | `boolean`    | When `selectedTabLabelId` is omitted, selects the first tab that is not disabled. Defaults to `false`, which selects the first tab even if it is disabled (its contents are then empty). |
| `tabGroupName`       | `string`     | The `name` of the radio buttons behind the headers. Generated automatically when omitted.                                                                                                |
| `headerClass`        | `ClassValue` | Class for the element containing the headers.                                                                                                                                            |
| `headerStyle`        | `StyleValue` | Style for the element containing the headers.                                                                                                                                            |
| `teleport`           | `string`     | Moves the headers to this target (`to` of `<Teleport>`).                                                                                                                                 |

##### 📣 Events (TabGroup)

| Event                       | Payload           | Description                                            |
| --------------------------- | ----------------- | ------------------------------------------------------ |
| `update:selectedTabLabelId` | `labelId: string` | Emitted when a header is selected (used by `v-model`). |
| `emit:changeSelectedTab`    | `labelId: string` | Emitted when a header is selected.                     |

> ⚠️ When you pass `selectedTabLabelId`, bind it with `v-model`. The selected tab is owned by the parent, so a one-way binding (`:selected-tab-label-id` without updating the value) keeps the tab from switching on click. Binding with `v-model` also lets the parent reselect a tab at any time, e.g. back to the first tab after saving.

##### 🧩 Slots (TabGroup)

| Slot      | Description                                                                                |
| --------- | ------------------------------------------------------------------------------------------ |
| `default` | The `TabContent` components.                                                               |
| `loading` | Shown over a `TabContent` while it is loading. The default indicator is used when omitted. |

##### 🔧 Props (TabContent)

| Prop          | Type                 | Description |
| ------------- | -------------------- | ----------- |
| `labelId`     | `string`             | Identifies the tab. Required. |
| `description` | `string`             | The header text. Required. |
| `disabled`    | `boolean`            | Makes the tab unselectable and does not render its contents. |
| `status`      | `'warn' \| 'error'`  | Changes the header color. |
| `headerClass` | `ClassValue`         | Class for the header of this tab. |
| `headerStyle` | `StyleValue`         | Style for the header of this tab. |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root element of each component.

##### 🧩 Slots (TabContent)

| Slot      | Slot props                                                     | Description                                                                                                                                                                                                                                                                        |
| --------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `icon`    | —                                                              | An icon shown before the header text. It is rendered in the header, not in the contents.                                                                                                                                                                                           |
| `default` | `activated: boolean`, `setLoading: (loading: boolean) => void` | The contents. `activated` is `true` while the tab is selected, after `TabGroup` is mounted. Pass it to your component as a prop to run the process on selection. `setLoading(true)` lays the loading indicator over the contents and blocks interaction until `setLoading(false)`. |

##### 🎨 Styling

| CSS variable        | Description               | Default     |
| ------------------- | ------------------------- | ----------- |
| `--dwui-overlay-color-loading`                | Overlay laid over the contents while loading.                           | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.45)` (dark)                                                          |
| `--dwui-size-loading-spinner`                 | Size of the default loading spinner.                                    | `40px`                                                                                                                 |
| `--dwui-border-color-loading-spinner`         | Color of the moving part of the default spinner.                        | `#ffffff`                                                                                                              |
| `--dwui-border-color-loading-spinner-track`   | Color of the track of the default spinner.                              | `rgba(255, 255, 255, 0.4)`                                                                                             |
| `--dwui-border-color-tab`                     | Border of the headers and the contents.                                 | `#565656` (light)<br>`#8a8a8a` (dark)                                                                                  |
| `--dwui-border-color-tab-header-accent`       | Bottom border of the headers.                                           | `#5ab4bd`                                                                                                              |
| `--dwui-background-tab-header`                | Header background.                                                      | `linear-gradient(#1313c7, navy)` (light)<br>`linear-gradient(#2a3a8f, #141c4d)` (dark)                                 |
| `--dwui-color-text-tab-header`                | Header text.                                                            | `azure`                                                                                                                |
| `--dwui-background-tab-header-selected`       | Background of the selected header.                                      | `linear-gradient(#1313c7, rgb(149, 149, 234), #1313c7)` (light)<br>`linear-gradient(#2a3a8f, #5a62b8, #2a3a8f)` (dark) |
| `--dwui-color-text-tab-header-selected`       | Text of the selected header.                                            | `azure`                                                                                                                |
| `--dwui-background-tab-header-disabled`       | Background of a disabled header.                                        | `gray` (light)<br>`#4a4a4a` (dark)                                                                                     |
| `--dwui-overlay-color-tab-header-hover`       | Color laid over a header on hover.                                      | `rgba(255, 255, 255, 0.35)` (light)<br>`rgba(255, 255, 255, 0.15)` (dark)                                              |
| `--dwui-background-tab-header-warn`           | Header background with `status="warn"`.                                 | `#efef13` (light)<br>`#8a8a10` (dark)                                                                                  |
| `--dwui-background-tab-header-warn-selected`  | Selected header background with `status="warn"`.                        | `linear-gradient(#fafa06, rgb(232, 238, 206), #fafa06)` (light)<br>`linear-gradient(#8a8a10, #a8a860, #8a8a10)` (dark) |
| `--dwui-color-text-tab-header-warn`           | Header text with `status="warn"`.                                       | `midnightblue` (light)<br>`#fffbd0` (dark)                                                                             |
| `--dwui-background-tab-header-error`          | Header background with `status="error"`.                                | `red` (light)<br>`#a01818` (dark)                                                                                      |
| `--dwui-background-tab-header-error-selected` | Selected header background with `status="error"`.                       | `linear-gradient(#ff0000, rgb(240, 136, 136), #ff0000)` (light)<br>`linear-gradient(#a01818, #c86060, #a01818)` (dark) |
| `--dwui-color-text-tab-header-error`          | Header text with `status="error"`.                                      | `azure`                                                                                                                |
| `--dwui-distance-tab-slide`                   | Where the contents slide in from when a tab is selected (`translateX`). | `-128px`                                                                                                               |
| `--dwui-duration-tab-slide`                   | Duration of the slide-in.                                               | `0.35s`                                                                                                                |
| `--dwui-easing-tab-slide`                     | Timing function of the slide-in.                                        | `cubic-bezier(0.22, 1, 0.36, 1)`                                                                                       |
| `--dwui-width-focus-ring`                     | Width of the focus ring.                                                | `2px`                                                                                                                  |
| `--dwui-outline-color-focus-ring`             | Color of the focus ring.                                                | `Highlight`                                                                                                            |
| `--dwui-offset-focus-ring`                    | Offset of the focus ring.                                               | `2px`                                                                                                                  |
