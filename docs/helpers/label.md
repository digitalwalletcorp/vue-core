#### Label Helpers

The type and the function for the texts that the components show.

```ts
import { resolveLabel } from '@digitalwalletcorp/vue-core';
import type { LabelCode, LabelText } from '@digitalwalletcorp/vue-core';
```

##### 🔤 LabelText

The texts that the components and the helper functions show, such as the title of a dialog, the message of a snackbar and the label of a `DataTable` header, take a `LabelText`.
Pass a translation key of your app, and the text is translated and follows a change of the language.

```ts
import { showConfirmationDialog } from '@digitalwalletcorp/vue-core';

const result = await showConfirmationDialog({ code: 'message.confirm-delete', bind: [userName] }, {
  title: 'title.delete'
});
```

| Form | Shown as |
| ---- | -------- |
| `string` | The translation when the string is a translation key of your app. Otherwise the string as it is. |
| `{ code: string; bind?: unknown[] }` (`LabelCode`) | The translation of `code` with the values of `bind` put into the message. A string in `bind` is also translated when it is a translation key. When `code` is not a translation key, `code` is shown as it is. |
| `() => string` | The string that the function returns, as it is. The function is called each time the text is rendered. |

The translation works when your app uses [vue-i18n](https://vue-i18n.intlify.dev/) with the Composition API mode (`legacy: false`) and the global injection, which is on by default.
No setting is needed for the components in your templates.
For the dialogs, windows and snackbars shown from code, install the [`VueCore`](https://github.com/digitalwalletcorp/vue-core/blob/main/README.md#%EF%B8%8F-adapting-to-your-application) plugin.
Without vue-i18n, every text is shown as it is.
To translate with another i18n library, pass `translate` to `VueCore`.

> 💡 **Usage Notes**
> * A string that only happens to be the same as a translation key is also translated. Pass a function to show such a string as it is.
> * Use a function for a text that is built from several translations, such as `` () => `${t('item.name')}: ${name}` ``.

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
| `label`   | `LabelText` |         | The text. |

| Returns  | Description |
| -------- | ----------- |
| `string` | The text. An empty string when `label` is not given. |
