#### Label Helpers

The type and the function for texts that can follow a change of the language.

```ts
import { resolveLabel } from '@digitalwalletcorp/vue-core';
import type { LabelText } from '@digitalwalletcorp/vue-core';
```

##### 🔤 LabelText

`LabelText` is `string | (() => string)`.
The texts that the components and the helper functions show, such as the title of a dialog, the message of a snackbar and the label of a `DataTable` header, take this type.
A string is shown as it is.
A function is called each time the text is rendered, so a text that reads the locale of your app follows a change of the language while it is shown.

```ts
import { useI18n } from 'vue-i18n';
import { showConfirmationDialog } from '@digitalwalletcorp/vue-core';

const { t } = useI18n();

const result = await showConfirmationDialog(() => t('message.confirm-delete'), {
  title: () => t('title.delete'),
  yesLabel: () => t('button.yes'),
  noLabel: () => t('button.no')
});
```

##### 🛠️ resolveLabel()

Returns the text of a `LabelText`.
Use it when your own component takes a `LabelText` and renders it.

```vue
<template>
  <span>{{ resolveLabel(props.label) }}</span>
</template>

<script setup lang="ts">
import { resolveLabel } from '@digitalwalletcorp/vue-core';
import type { LabelText } from '@digitalwalletcorp/vue-core';

const props = defineProps<{ label?: LabelText }>();
</script>
```

| Parameter | Type        | Default | Description |
| --------- | ----------- | ------- | ----------- |
| `label`   | `LabelText` |         | The text, or the function that returns it. |

| Returns  | Description |
| -------- | ----------- |
| `string` | The text. An empty string when `label` is not given. |
