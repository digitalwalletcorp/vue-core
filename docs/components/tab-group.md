#### TabGroup / TabContent

`TabGroup` switches between the `TabContent` components placed inside it with tab headers.
All `TabContent` components are rendered at once and only the selected one is shown, so each keeps its state while hidden.

> ⚠️ Place each `TabContent` directly inside `TabGroup` (or render them with `v-for` directly inside it). `TabGroup` builds the headers from its direct children, so a `TabContent` wrapped in another component is not recognized.

```vue
<template>
  <TabGroup v-model:selected-tab-id="selectedTab">
    <!-- Optional: replaces the default loading indicator -->
    <template #loading><SvgHourglass size="48px" /></template>

    <!-- Header with an icon -->
    <TabContent tab-id="basic" label="Basic">
      <template #icon><SvgBustInSilhouette /></template>
      <BasicTab />
    </TabContent>

    <!-- Receive the slot props to load data when the tab is selected -->
    <TabContent
      v-slot="{ activated, setLoading }"
      tab-id="history"
      label="History"
      :status="hasError ? 'error' : undefined"
    >
      <HistoryTab :activated="activated" :set-loading="setLoading" />
    </TabContent>

    <!-- Header with a badge: hidden while the count is 0, shown as "99+" above 99 -->
    <TabContent tab-id="inbox" label="Inbox" :badge="{ value: unreadCount, max: 99 }">
      <InboxTab />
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

| Prop                 | Type         | Default | Description |
| -------------------- | ------------ | ------- | ----------- |
| `selectedTabId`      | `string`     |         | The `tabId` of the selected tab. Bind it with `v-model:selected-tab-id`. The first tab is selected when omitted. |
| `selectFirstEnabled` | `boolean`    | `false` | When `selectedTabId` is omitted, selects the first tab that is not disabled. With `false`, the first tab is selected even if it is disabled (its contents are then empty). |
| `tabGroupName`       | `string`     |         | The `name` of the radio buttons behind the headers. Generated automatically when omitted. |
| `headerClass`        | `ClassValue` |         | Class for the element containing the headers. |
| `headerStyle`        | `StyleValue` |         | Style for the element containing the headers. |
| `teleport`           | `string`     |         | Moves the headers to this target (`to` of `<Teleport>`). |

##### 📣 Events (TabGroup)

| Event                       | Payload           | Description                                            |
| --------------------------- | ----------------- | ------------------------------------------------------ |
| `update:selectedTabId` | `tabId: string` | Emitted when a header is selected (used by `v-model`). |

> ⚠️ When you pass `selectedTabId`, bind it with `v-model`. The selected tab is owned by the parent, so a one-way binding (`:selected-tab-id` without updating the value) keeps the tab from switching on click. Binding with `v-model` also lets the parent reselect a tab at any time, e.g. back to the first tab after saving.

##### 🧩 Slots (TabGroup)

| Slot      | Description                                                                                |
| --------- | ------------------------------------------------------------------------------------------ |
| `default` | The `TabContent` components.                                                               |
| `loading` | Shown over a `TabContent` while it is loading. The default indicator is used when omitted. |

##### 🔧 Props (TabContent)

| Prop          | Type                                  | Default | Description |
| ------------- | ------------------------------------- | ------- | ----------- |
| `tabId`       | `string`                              |         | Identifies the tab. Required. |
| `label`       | `LabelText`                           |         | The header text. Required. |
| `disabled`    | `boolean`                             |         | Makes the tab unselectable and does not render its contents. |
| `status`      | `'warn' \| 'error'`                   |         | Changes the header color. |
| `badge`       | `number \| string \| TabBadgeOptions` |         | A badge shown after the header text. A number is hidden when it is `0`. A string is shown as is. Pass `TabBadgeOptions` to show `0` or to set an upper limit. |
| `headerClass` | `ClassValue`                          |         | Class for the header of this tab. |
| `headerStyle` | `StyleValue`                          |         | Style for the header of this tab. |

##### 🔧 TabBadgeOptions

| Property   | Type      | Default | Description |
| ---------- | --------- | ------- | ----------- |
| `value`    | `number`  |         | The number shown in the badge. Required. |
| `showZero` | `boolean` | `false` | Shows the badge even when `value` is `0`. |
| `max`      | `number`  |         | The upper limit of the number shown. A larger `value` is shown as the limit followed by `+` (e.g. `99+`). |

> 💡 Non-prop attributes (`class`, `style`, `aria-*`, etc.) are applied directly to the root element of each component.

##### 🧩 Slots (TabContent)

| Slot      | Slot props                                                     | Description                                                                                                                                                                                                                                                                        |
| --------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `icon`    | —                                                              | An icon shown before the header text. It is rendered in the header, not in the contents.                                                                                                                                                                                           |
| `default` | `activated: boolean`, `setLoading: (loading: boolean) => void` | The contents. `activated` is `true` while the tab is selected, after `TabGroup` is mounted. Pass it to your component as a prop to run the process on selection. `setLoading(true)` lays the loading indicator over the contents and blocks interaction until `setLoading(false)`. |

##### 🎨 Styling

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-overlay-color-tab-loading`               | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.5)` (dark)                                                           | Overlay laid over the contents while loading. |
| `--dwui-size-tab-loading-spinner`                | `40px`                                                                                                                 | Size of the default loading spinner. |
| `--dwui-border-width-tab-loading-spinner`        | `4px`                                                                                                                  | Width of the ring of the default spinner. |
| `--dwui-border-color-tab-loading-spinner`        | `rgba(0, 0, 0, 0.15)` (light)<br>`rgba(255, 255, 255, 0.2)` (dark)                                                     | Color of the track of the default spinner. |
| `--dwui-border-color-tab-loading-spinner-accent` | `rgba(47, 90, 74, 0.8)` (light)<br>`rgba(140, 200, 170, 0.8)` (dark)                                                   | Color of the moving part of the default spinner. |
| `--dwui-border-color-tab`                        | `#565656` (light)<br>`#8a8a8a` (dark)                                                                                  | Border of the headers and the contents. |
| `--dwui-border-color-tab-header-accent`          | `#5ab4bd`                                                                                                              | Bottom border of the headers. |
| `--dwui-background-tab-header`                   | `linear-gradient(#1313c7, navy)` (light)<br>`linear-gradient(#2a3a8f, #141c4d)` (dark)                                 | Header background. |
| `--dwui-color-text-tab-header`                   | `azure`                                                                                                                | Header text. |
| `--dwui-background-tab-header-selected`          | `linear-gradient(#1313c7, rgb(149, 149, 234), #1313c7)` (light)<br>`linear-gradient(#2a3a8f, #5a62b8, #2a3a8f)` (dark) | Background of the selected header. |
| `--dwui-color-text-tab-header-selected`          | `azure`                                                                                                                | Text of the selected header. |
| `--dwui-background-tab-header-disabled`          | `gray` (light)<br>`#4a4a4a` (dark)                                                                                     | Background of a disabled header. |
| `--dwui-overlay-color-tab-header-hover`          | `rgba(255, 255, 255, 0.35)` (light)<br>`rgba(255, 255, 255, 0.15)` (dark)                                              | Color laid over a header on hover. |
| `--dwui-background-tab-header-warn`              | `#efef13` (light)<br>`#8a8a10` (dark)                                                                                  | Header background with `status="warn"`. |
| `--dwui-background-tab-header-warn-selected`     | `linear-gradient(#fafa06, rgb(232, 238, 206), #fafa06)` (light)<br>`linear-gradient(#8a8a10, #a8a860, #8a8a10)` (dark) | Selected header background with `status="warn"`. |
| `--dwui-color-text-tab-header-warn`              | `midnightblue` (light)<br>`#fffbd0` (dark)                                                                             | Header text with `status="warn"`. |
| `--dwui-background-tab-header-error`             | `red` (light)<br>`#a01818` (dark)                                                                                      | Header background with `status="error"`. |
| `--dwui-background-tab-header-error-selected`    | `linear-gradient(#ff0000, rgb(240, 136, 136), #ff0000)` (light)<br>`linear-gradient(#a01818, #c86060, #a01818)` (dark) | Selected header background with `status="error"`. |
| `--dwui-color-text-tab-header-error`             | `azure`                                                                                                                | Header text with `status="error"`. |
| `--dwui-background-tab-badge`                    | `#d81f13`                                                                                                              | Badge background. |
| `--dwui-color-text-tab-badge`                    | `#ffffff`                                                                                                              | Badge text. |
| `--dwui-distance-tab-slide`                      | `-128px`                                                                                                               | Where the contents slide in from when a tab is selected (`translateX`). |
| `--dwui-duration-tab-slide`                      | `0.35s`                                                                                                                | Duration of the slide-in. |
| `--dwui-easing-tab-slide`                        | `cubic-bezier(0.22, 1, 0.36, 1)`                                                                                       | Timing function of the slide-in. |
| `--dwui-outline-width-focus-ring`                | `2px`                                                                                                                  | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`                | `Highlight`                                                                                                            | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`               | `2px`                                                                                                                  | Offset of the focus ring. |
