#### HourglassLoading

Shows a rotating hourglass ([`SvgHourglass`](https://www.npmjs.com/package/@digitalwalletcorp/vue-svg-icons)) while `loading` is `true`, and the slot contents once it becomes `false`.

```vue
<template>
  <!-- Show the value once it has been loaded -->
  <HourglassLoading :loading="isLoading">{{ value }}</HourglassLoading>

  <!-- Change the speed of the falling sand and the size -->
  <HourglassLoading
    :loading="isLoading"
    :duration="3"
    size="16px"
  >
    {{ value }}
  </HourglassLoading>
</template>
```

##### 🔧 Props

| Prop       | Type               | Default   | Description |
| ---------- | ------------------ | --------- | ----------- |
| `loading`  | `boolean`          |           | Shows the hourglass while `true`. Required. |
| `duration` | `number`           |           | Seconds for the sand to fall. The default of `SvgHourglass` applies when omitted. |
| `size`     | `number \| string` | `'1em'`   | Height of the hourglass. Numbers are treated as px. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `default` | The contents shown once `loading` becomes `false`. |
