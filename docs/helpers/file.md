#### File Helpers

Functions for saving files from the browser.

> 💡 **Usage Notes**
> * These functions work with the DOM directly. Use them only in the browser, not during server-side rendering (SSR).

```ts
import { saveFile } from '@digitalwalletcorp/vue-core';
```

##### 🛠️ saveFile()

Saves data as a file through the download of the browser.
Pass a `Blob`, an `ArrayBuffer` or a string that is a data URL.
Without `data`, an empty file is saved.
The returned promise resolves after the download has been initiated.

```ts
import { saveFile } from '@digitalwalletcorp/vue-core';

const onClickDownload = async () => {
  const response = await fetch('/api/report');
  await saveFile('report.pdf', await response.blob());
};
```

| Parameter          | Type                                     | Default | Description |
| ------------------ | ---------------------------------------- | ------- | ----------- |
| `filename`         | `string`                                 |         | The name of the saved file. |
| `data`             | `string \| Blob \| ArrayBuffer \| null`  |         | The contents of the file. A string is used as the URL of the download link, so pass a data URL. |
| `options.mimeType` | `string`                                 |         | The MIME type of the file when `data` is an `ArrayBuffer`. |
