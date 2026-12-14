#### DataTable

A table component for displaying record lists. Renders headers and page controls while delegating row rendering to the default slot for maximum cell customization.

```vue
<template>
  <DataTable
    v-slot="{ rows, clickRow, rowNumber }"
    :data-list="dataList"
    :headers="headers"
    :loading="loading"
    :total-count="totalCount"
    :current="page"
    :limit="limit"
    :labels="{ totalCount: 'Total', totalUnit: 'records' }"
    @emit:change-page="onChangePage"
    @emit:change-limit="onChangeLimit"
    @emit:change-sort="onChangeSort"
    @emit:select-row="selected = $event"
    @emit:download-page="downloadPage('members.csv', dataList, { headers, current: page, limit })"
  >
    <tr
      v-for="(row, index) in rows"
      :key="row.id"
      @click="clickRow(row, index)"
    >
      <td>{{ rowNumber(index) }}</td>
      <td>{{ row.name }}</td>
      <td>{{ row.amount }}</td>
    </tr>
  </DataTable>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { downloadPage } from '@digitalwalletcorp/vue-core';
import type { DataTableHeader, DataTableSortContext } from '@digitalwalletcorp/vue-core';

interface Member {
  id: number;
  name: string;
  amount: string;
}

const headers: DataTableHeader<Member>[] = [
  {
    id: 'no',
    label: 'No.',
    csv: [{ key: '$index' }]
  },
  {
    id: 'name',
    label: 'Name',
    csv: true
  },
  {
    id: 'amount',
    label: 'Amount',
    type: 'number',
    width: 120,
    csv: [{ format: (row) => row.amount.replace(/,/g, '') }]
  }
];
const dataList = ref<Member[]>([]);
const selected = ref<Member>();
const loading = ref(false);
const totalCount = ref(0);
const page = ref(1);
const limit = ref(100);
const sort = ref<DataTableSortContext>();

// Handlers update state and trigger data re-fetching
const onChangePage = async (newPage: number) => {
  page.value = newPage;
  await search();
};
const onChangeLimit = async (newLimit: number) => {
  limit.value = newLimit;
  page.value = 1;
  await search();
};
const onChangeSort = async (context: DataTableSortContext) => {
  sort.value = context;
  page.value = 1;
  await search();
};
</script>
```

> 💡 **Usage Notes**
> `DataTable` is a controlled component. It does not mutate your data directly, handle emitted events (`@emit:change-sort`, `@emit:change-page`, etc.) to update your application state.

> * **Row Selection:** Call `clickRow(row, index)` in your row's `@click` handler. Clicking a row focuses the table, and the `↑` / `↓` keys move the selection while the table has focus. Selection persists across re-fetches if row content is identical. Selection is automatically reset when `loading` changes from `true` to `false`.
> * **Localization:** Pass translation keys of your app to header `label` properties, and they follow runtime language switches. The texts of the table are translated by the `dwui.data-table.*` keys. See [Translation](https://github.com/digitalwalletcorp/vue-core/blob/main/README.md#%EF%B8%8F-adapting-to-your-application).
> * **Application-wide Defaults:** You can set `dataTable` in the options of `VueCore` to set default props, such as `labels` and `sortMode`, for all `DataTable` components. Props passed directly to a component will override these defaults. See [Application-wide Options](https://github.com/digitalwalletcorp/vue-core/blob/main/README.md#%EF%B8%8F-adapting-to-your-application).
> * **Attributes:** Non-prop attributes (`class`, `style`, etc.) fall through to the root `<section>` element.

##### 🔧 Props

| Prop            | Type                                    | Default              | Description |
| --------------- | --------------------------------------- | -------------------- | ----------- |
| `dataList`         | `T[]`                                   |                      | The rows shown on the current page. Required. |
| `headers`          | `DataTableHeader<T>[]`                  |                      | The column headers. See below. Without headers, the header row is not rendered, and features like sorting, column resizing, and CSV download are disabled. Clicking a download button will show a warning dialog (translatable with `dwui.data-table.headers-required`) instead of emitting an event. |
| `loading`          | `boolean`                               | `false`              | Shows the loading indicator instead of the rows. |
| `totalCount`       | `number`                                | length of `dataList` | The total number of records over all pages. |
| `current`          | `number`                                | `1`                  | The current page, starting at 1. |
| `limit`            | `number`                                | `100`                | The number of rows per page. |
| `maxLimit`         | `number`                                | `9999`               | The largest value the user can enter for rows per page. |
| `maxPagination`    | `number`                                | `7`                  | The number of page links shown. |
| `selectable`       | `boolean`                               | `true`               | Lets the user select a row by clicking it. |
| `controls`         | `'both' \| 'top' \| 'bottom' \| 'none'` | `'both'`             | Where to show the controls (pagination, total count, rows per page, download buttons). |
| `pagination`       | `'both' \| 'top' \| 'bottom' \| 'none'` | `'both'`             | Where to show the pagination. It is only shown where the controls are. |
| `showDownloadPage` | `boolean`                               | `true`               | Shows the button that downloads the current page. |
| `showDownloadAll`  | `boolean`                               | `true`               | Shows the button that downloads all the records. |
| `showTotal`        | `boolean`                               | `true`               | Shows the total count. |
| `showLimit`        | `boolean`                               | `true`               | Shows the rows-per-page input. |
| `showPageSelect`   | `boolean`                               | `false`              | Shows a dropdown in the pagination that lists every page with its row range. |
| `showNoData`       | `boolean`                               | `true`               | Shows a row with `labels.noData` when `dataList` is empty. |
| `resizable`        | `boolean`                               | `true`               | Lets the user resize the columns by dragging the border between headers. |
| `sortable`         | `boolean`                               | `true`               | Lets the user sort by clicking a header. |
| `sortMode`         | `'page' \| 'remote'`                    | `'remote'`           | How sorting works. `remote` only emits the sort condition with `emit:changeSort`, so that you fetch the rows sorted on the server, and the condition is kept when `loading` finishes. `page` sorts the rows shown and passes them to the default slot as `rows`, and the sort is reset when `loading` finishes. |
| `reorderable`      | `boolean`                               | `false`              | Lets the user reorder the rows by dragging them. Sorting is disabled while it is `true`. See Row Reordering below. |
| `tableLayout`      | `'auto' \| 'fixed'`                     | `'auto'`             | How the column widths are decided. `auto` adjusts them to the content. `fixed` keeps the `width` of each header. |
| `outerStyle`       | `StyleValue`                            |                      | Style for the whole component, including the controls. See Sizing below. |
| `tableStyle`       | `StyleValue`                            |                      | Style for the table. See Sizing below. |
| `labels`           | `DataTableLabels`                       |                      | The texts shown by the component. See below. |
| `formatTotalCount` | `(count: number) => string`             | `en-US` grouping     | Formats the total count. |

`T` represents the row type inferred from `dataList`.

**`DataTableHeader<T>`**

| Property   | Type                                 | Default    | Description |
| ---------- | ------------------------------------ | ---------- | ----------- |
| `id`       | `string`                             |            | Unique column identifier and default sort key. Required. |
| `label`    | `LabelText`                          |            | Header display text. Required. |
| `html`     | `boolean`                            | `false`    | Renders `label` as HTML. |
| `sortKey`  | `string`                             |            | Sort property key when different from `id`. Dot notation supported (e.g. `'address.city'`). |
| `type`     | `'string' \| 'number' \| 'boolean' \| 'object'` | `'string'` | Value comparison type for sorting. `number` parses formatted strings (e.g. `'1,234'`). |
| `compare`  | `(a: T, b: T) => number`             |            | Custom sort comparator. Overrides `sortKey` and `type`. |
| `width`    | `string \| number`                   |            | The width of the column. A number is in pixels. See Column Widths below. |
| `minWidth` | `string \| number`                   |            | The minimum width of the column. See Column Widths below. |
| `maxWidth` | `string \| number`                   |            | The upper limit of `width`. See Column Widths below. |
| `nowrap`   | `boolean`                            |            | Whether the header label stays on one line. By default it stays on one line with `tableLayout="auto"` and wraps with `tableLayout="fixed"`. |
| `rowspan`  | `string \| number`                   |            | The `rowspan` of the header cell. |
| `colspan`  | `string \| number`                   |            | The `colspan` of the header cell. |
| `title`    | `LabelText`                          |            | The `title` attribute of the header cell. |
| `csv`      | `boolean \| DataTableCsvColumn<T>[]` |            | CSV export column definition. Set `true` to export `id` under `label`. Omit to exclude. |
| `children` | `DataTableChildHeader<T>[]`          |            | The columns grouped under this header. See Grouped Headers below. |

[`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) is a string, a `{ code, bind }` object or a function. A string that is a translation key of your app is translated.

**Grouped Headers**

To show a header over several columns, list those columns in its `children`.
The header row then has two levels.

```ts
const headers: DataTableHeader<Row>[] = [
  { id: 'name', label: 'Name', width: 160 },
  {
    id: 'jpy',
    label: 'JPY',
    children: [
      { id: 'jpyAmount', label: 'Amount', width: 140, type: 'number' },
      { id: 'jpyFee', label: 'Fee', width: 60, type: 'number' }
    ]
  },
  {
    id: 'usd',
    label: 'USD',
    children: [
      { id: 'usdAmount', label: 'Amount', width: 140, type: 'number' },
      { id: 'usdFee', label: 'Fee', width: 60, type: 'number' }
    ]
  }
];
```

```
+------+-----------------+-----------------+
|      |       JPY       |       USD       |
| Name +----------+------+----------+------+
|      |  Amount  | Fee  |  Amount  | Fee  |
+------+----------+------+----------+------+
```

The rows in the default slot stay the same: one `<td>` for each column, in the order of the columns.

- A child takes the same properties as a header, except `children`. Headers can be grouped in two levels only.
- The `id` of a child must be unique in the whole table.
- Sorting and column resizing work on the children. The header that groups them cannot be clicked to sort.
- On the header that groups the columns, only `id`, `label`, `html`, `title`, `width` and `nowrap` are used.
- When no child has `width`, the `width` of the header that groups them is divided equally among the children. When a child has `width`, the `width` of the header that groups them is not used.
- `emit:updateHeader` passes the headers in the same nested form, with the new widths set on the children.
- The CSV has one header row. To tell apart children that have the same `label`, give each a column name with `csv`, for example `csv: [{ label: 'JPY Amount' }]`.

If your own code loops over `headers`, for example to build another table from the same definition, use `toDataTableColumns()` to get the columns.
A header that has `children` is replaced with its children.

```ts
import { toDataTableColumns } from '@digitalwalletcorp/vue-core';

const columnIds = toDataTableColumns(headers).map(column => column.id);
// ['name', 'jpyAmount', 'jpyFee', 'usdAmount', 'usdFee']
```

**Column Widths**

How `width`, `minWidth` and `maxWidth` work depends on the `tableLayout` prop.

| Property   | `tableLayout="auto"` | `tableLayout="fixed"` |
| ---------- | -------------------- | --------------------- |
| `width`    | The column gets narrower than this when the columns do not fit in the table, and wider when its content is longer. | The column keeps this width. When the columns do not fit, the table scrolls horizontally. Content that is too long for the column wraps, including the header label. |
| `minWidth` | The column never gets narrower than this. | Works only on a column without `width`, which never gets narrower than this. |
| `maxWidth` | Has no effect on its own. With a `width` in pixels, the smaller of the two is used. | Same as `auto`. |

When the table is wider than the columns need, the columns without `width` take the remaining space.
If every column has `width`, all the columns get wider in proportion.

With `tableLayout="fixed"`, leave `width` unset on one column so that it takes the remaining space, and set `minWidth` on that column.

A `width` in percent is a share of the table width, so the columns get narrower with the table and the table does not scroll horizontally, even with `tableLayout="fixed"`.
Combining it with `minWidth` or `maxWidth` makes the resulting width hard to predict.

**Column Width Example**

The width of column X in a table of four columns, where the other three have `width: 150` and the table is 500px wide.

| Column X | `tableLayout="auto"` | `tableLayout="fixed"` |
| --- | --- | --- |
| `width: 200` | `152px` (shrinks to fit) | `200px` |
| `minWidth: 200` only | `200px` | `200px` |
| `maxWidth: 200` only | `50px` (ignored) | `50px` (ignored) |
| `width: 200` + `minWidth: 100` | `169px` (shrinks, but not below `100px`) | `200px` |
| `width: 200` + `maxWidth: 300` | `152px` (`maxWidth` ignored) | `200px` (`maxWidth` ignored) |

**Text Wrapping**

| Text | `tableLayout="auto"` | `tableLayout="fixed"` |
| --- | --- | --- |
| Header label | Stays on one line. The column gets wider to fit it. | Wraps. |
| Header label with `nowrap: true` | Same as above. | Stays on one line. The part that does not fit is cut off with an ellipsis. |
| Header label with `nowrap: false` | Wraps when the column is narrower than the label. | Wraps. |
| Cell | Wraps. | Wraps. |
| Cell with `white-space: nowrap` | Stays on one line. The column gets wider to fit it. | Stays on one line. The part that does not fit is cut off with an ellipsis. |

**`DataTableCsvColumn<T>`**

| Property   | Type                       | Default               | Description |
| ---------- | -------------------------- | --------------------- | ----------- |
| `disabled` | `boolean`                  |                       | Excludes this column from CSV export. |
| `key`      | `string`                   | `id` of the header    | Property key. Dot notation supported. Use `'$index'` for 1-based row numbers. |
| `label`    | `LabelText`                | `label` of the header | Exported column header name. |
| `format`   | `(row: T) => unknown`      |                       | Custom value transformer for CSV export. Overrides `key`. |

**`DataTableLabels`**

Each property takes a `LabelText`.
A property that is not set is translated by its key, and the default is the English text.

| Property       | Default                | Description |
| -------------- | ---------------------- | ----------- |
| `totalCount`    | `'Total'`              | Label before total count. |
| `totalUnit`     | `''`                   | Label after total count. |
| `limit`         | `'Rows per page'`      | Rows-per-page input label. |
| `noData`        | `'No data found'`      | Empty state message. |
| `pageNumber`    | `'Page'`               | Label of the page dropdown shown with `showPageSelect`. |
| `downloadPage`  | `'Download this page'` | Page download button tooltip title. |
| `downloadAll`   | `'Download all'`       | All records download button tooltip title. |
| `firstPage`     | `'First page'`         | Accessible name of the button that goes to the first page. |
| `previousPage`  | `'Previous page'`      | Accessible name of the button that goes to the previous page. |
| `previousPages` | `'Previous pages'`     | Accessible name of the button that goes to the previous group of page numbers. |
| `nextPages`     | `'Next pages'`         | Accessible name of the button that goes to the next group of page numbers. |
| `nextPage`      | `'Next page'`          | Accessible name of the button that goes to the next page. |
| `lastPage`      | `'Last page'`          | Accessible name of the button that goes to the last page. |

##### 📤 Events

| Event               | Payload                                   | Description |
| ------------------- | ----------------------------------------- | ----------- |
| `emit:selectRow`    | `row: T \| undefined`, `index: number` | Emitted on selection change (click, arrow keys, or clear). Payload is `undefined` and `-1` when cleared. |
| `emit:dblclickRow`  | `row: T`, `index: number`              | Emitted on row double-click (selects row first). |
| `emit:changeSort`   | `context: DataTableSortContext`        | Emitted on header click with `{ sortKey, descending }`. Toggles asc/desc. |
| `emit:reorder`      | `from: number`, `to: number`           | Emitted when a row is dropped at another position. `from` is the index of the row in `dataList` before the move, and `to` is its index after the move. |
| `emit:updateHeader` | `headers: DataTableHeader<T>[]`        | Emitted when columns are resized with updated headers and pixel widths. |
| `emit:changePage`   | `page: number`                         | Emitted when page is changed. |
| `emit:changeLimit`  | `limit: number`                        | Emitted when rows-per-page value changes (clamped between 1 and `maxLimit`). |
| `emit:downloadPage` | -                                      | Emitted when page download button is clicked. |
| `emit:downloadAll`  | -                                      | Emitted when all records download button is clicked. |

##### 🧩 Slots

| Slot      | Slot props | Description |
| --------- | ---------- | ----------- |
| `default` | `rows: T[]`<br>`clickRow: (row: T, index: number) => void`<br>`dblclickRow: (row: T, index: number) => void`<br>`rowNumber: (index: number) => number`<br>`selectedIndex: number` | The rows. Render `rows`, which is `dataList` in the sorted order when `sortMode` is `page`, and `dataList` itself otherwise. `clickRow` selects the row, or clears the selection when it is already selected. `rowNumber` returns the 1-based number of the row over all pages. `selectedIndex` is `-1` when nothing is selected. |
| `loading` | —                                                                                                                                                                  | Shown in place of the rows while `loading` is `true`. Defaults to a spinner. |

##### 🔌 Exposed

| Method             | Returns                | Description |
| ------------------ | ---------------------- | ----------- |
| `getSortContext()` | `DataTableSortContext` | `{ sortKey, descending }` of the current sort. `sortKey` is `''` when not sorted. |

##### 📐 Sizing

Without any size, the component is as wide as its container, the table fills that width, and the height follows the number of rows.
To change this, set the widths and heights in `tableStyle` and `outerStyle`, written as in CSS.

```vue
<template>
  <!-- A 1400px table. It scrolls sideways where the container is narrower. -->
  <DataTable
    :data-list="dataList"
    :headers="headers"
    :table-style="{ width: '1400px' }"
  />

  <!-- The rows scroll once the table gets taller than 300px. -->
  <DataTable
    :data-list="dataList"
    :headers="headers"
    :table-style="{ maxHeight: '300px' }"
  />

  <!-- The entire component, including controls, is fixed at 300px height. The table area scrolls. -->
  <DataTable
    :data-list="dataList"
    :headers="headers"
    :outer-style="{ height: '300px' }"
  />
</template>
```

| What you want                                                                      | Prop         | Properties                           |
| ---------------------------------------------------------------------------------- | ------------ | ------------------------------------ |
| Set a fixed width for the **table itself**. It will scroll horizontally if needed. | `tableStyle` | `width`                              |
| Keep the **table itself** from getting too narrow or wide.                         | `tableStyle` | `minWidth` / `maxWidth`              |
| Scroll rows within a fixed-height area (**table only**, not including controls).   | `tableStyle` | `height` / `minHeight` / `maxHeight` |
| Set a fixed width for the **entire component** (including controls).               | `outerStyle` | `width` / `minWidth` / `maxWidth`    |
| Fit the **entire component** (including controls) within a given height.           | `outerStyle` | `height` / `minHeight` / `maxHeight` |

When both `outerStyle` and `tableStyle` have a height, the height of `outerStyle` is used.
The other properties of `tableStyle` are applied to the `<table>`, and those of `outerStyle` to the root element.

There is no prop for a class.
To style the table with your own CSS, use the `.dwui-data-table table` selector.
Set the widths and heights with `tableStyle` and `outerStyle`, not in your CSS.

```css
.order-list .dwui-data-table table {
  font-size: 13px;
}
```

Setting `class` or `style` directly on `<DataTable>` is not recommended.
They are applied to the root element as they are, but use `outerStyle` for the size of the whole component.

##### ↕️ Row Reordering

Set `reorderable` to let the user change the order of the rows by dragging them.
While a row is dragged, a line shows where it will be placed.
`DataTable` does not change `dataList`. Move the row in the handler of `emit:reorder`.

```vue
<template>
  <DataTable
    v-slot="{ rows }"
    :data-list="dataList"
    :headers="headers"
    reorderable
    @emit:reorder="onReorder"
  >
    <tr
      v-for="row in rows"
      :key="row.id"
    >
      <td>{{ row.name }}</td>
    </tr>
  </DataTable>
</template>

<script setup lang="ts">
const onReorder = (from: number, to: number) => {
  const [row] = dataList.value.splice(from, 1);
  dataList.value.splice(to, 0, row);
};
</script>
```

* Sorting by clicking a header is disabled, whatever `sortable` is.
* A table that renders more than one `<tr>` for a row of `dataList` is not supported.
* A row can only be moved within the rows shown on the current page.
* A drag does not start while an input, a select, a textarea or a button in the row has focus.

##### 📄 CSV Download

Use `downloadPage()` and `downloadAll()` in the handlers of `emit:downloadPage` and `emit:downloadAll` to save the rows as a CSV file.
They take the `headers`, `current`, `limit` and `totalCount` that you pass to `DataTable`, so an object that holds them can be passed as it is.
The columns are the ones configured with `csv` in `headers`.

```vue
<template>
  <DataTable
    :data-list="dataList"
    :headers="headers"
    :current="page"
    :limit="limit"
    :total-count="totalCount"
    @emit:download-page="downloadPage('members.csv', dataList, { headers, current: page, limit })"
    @emit:download-all="downloadAll('members.csv', { limit: 100, fetchPage: fetchAllMembers }, { headers, totalCount }, { confirmThreshold: 1000 })"
  >
    ...
  </DataTable>
</template>

<script setup lang="ts">
import { downloadAll, downloadPage, type DataTablePageRange } from '@digitalwalletcorp/vue-core';

const fetchAllMembers = async ({ limit, offset }: DataTablePageRange): Promise<Member[]> => {
  const response = await fetch(`/api/members?limit=${limit}&offset=${offset}`);
  return response.json();
};
</script>
```

| Function                                        | Returns         | Description |
| ----------------------------------------------- | --------------- | ----------- |
| `downloadPage(filename, rows, table, options?)` | `Promise<void>` | Saves the rows of the current page as a CSV file. The rows are numbered from `(current - 1) * limit + 1`. |
| `downloadAll(filename, rows, table, options?)`  | `Promise<void>` | Loads all the rows and saves them as a CSV file. The rows are numbered from `1`. `rows` is an array of all the rows, or an object with `limit` and `fetchPage` that loads the rows page by page. |
| `dataTableToCsv(rows, table, options?)`         | `string`        | Returns the CSV text that `downloadPage()` saves, for sending it to a server or showing it. |

The file starts with a BOM, and the lines end with CRLF, so that spreadsheet applications open it as it is.

`fetchPage` is called for each page in order, until a page has fewer rows than `limit`.
It receives an object with the following members:

| Property | Type     | Description |
| -------- | -------- | ----------- |
| `limit`  | `number` | The number of rows of a page. |
| `offset` | `number` | The position of the first row of the page, counted from `0`. |
| `page`   | `number` | The number of the page, counted from `1`. |

`options` has the following members:

| Property           | Type                          | Default                                             | Description |
| ------------------ | ----------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `delimiter`        | `string`                      | `'\t'`                                              | The character between the columns. Pass `','` for a comma-separated file. |
| `encoding`         | `'utf-16' \| 'utf-8'`         | `'utf-16'`                                          | The encoding of the file. |
| `formatValue`      | `(value: unknown) => unknown` |                                                     | Converts each cell value before it is written, for example to translate a message key. |
| `confirm`          | `boolean`                     | `false`                                             | `downloadAll()` only. Asks the user before loading when `true`, whatever the number of rows. |
| `confirmThreshold` | `number`                      |                                                     | `downloadAll()` only. Asks the user before loading when the number of rows is over this value. The number is `totalCount` of `table`, or the length of `rows` when it is an array. When the number is unknown, the user is asked. |
| `confirmMessage`   | `LabelText`                   | `'This may take a while. Do you want to continue?'` | `downloadAll()` only. The text of the dialog. Translated by `dwui.data-table.confirm-download-all`. |
| `progress`         | `LabelText \| false`          | `'Downloading all data. Please wait a moment.'`     | `downloadAll()` only. The snackbar shown while loading. `false` shows none. Translated by `dwui.data-table.downloading-all`. |
| `timezone`         | `string \| false`             |                                                     | `downloadAll()` only. The timezone of the time on the snackbar. Without it, the time is shown in UTC. `false` shows no time. |

###### useDataTableDownload()

Returns `downloadPage()` and `downloadAll()` that use the `csv` options of `VueCore` as their defaults, and the `snackbar.timezone` as the default `timezone`.
Call it in `setup()`.

```ts
// Nuxt: plugins/vue-core.ts
import { VueCore } from '@digitalwalletcorp/vue-core';

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(VueCore, {
    csv: {
      // Cell values that are message keys are written as the translated text
      formatValue: (value) => typeof value === 'string' ? nuxtApp.$i18n.t(value) : value,
      confirmMessage: 'Downloading all records may take a while. Do you want to continue?'
    },
    snackbar: {
      timezone: () => userSession.timezone
    }
  });
});
```

```vue
<script setup lang="ts">
import { useDataTableDownload } from '@digitalwalletcorp/vue-core';

const { downloadPage, downloadAll } = useDataTableDownload();
</script>
```

An option given to the call wins over the value of the options.
The `csv` property of the options of `VueCore` takes `delimiter`, `encoding`, `formatValue`, `confirmMessage` and `progress`.

###### Lower-level helpers

Use `headersToCsvColumns()` and `rowToCsvColumns()` to build the CSV columns yourself, for example to write them with another CSV library.

```ts
import { headersToCsvColumns, rowToCsvColumns } from '@digitalwalletcorp/vue-core';

// Generate CSV header row
const headerRow = headersToCsvColumns(headers);

// Map table rows to CSV data rows
const dataRows = dataList.value.map((row, index) =>
  rowToCsvColumns(headers, row, (page.value - 1) * limit.value + index + 1)
);
```

| Function                                         | Returns     | Description |
| ------------------------------------------------ | ----------- | ----------- |
| `headersToCsvColumns(headers)`                   | `string[]`  | Formatted header names for columns configured with `csv`. |
| `rowToCsvColumns(headers, row, rowNumber?)`      | `unknown[]` | Column values for a given row. `rowNumber` populates `'$index'` keys. |

##### 🎨 Styling

The root `<section>` has the `dwui-data-table` class, and `dwui-selectable` while `selectable` is `true`. The selected row gets the `dwui-selected` class.
The root also has `dwui-reorderable` while `reorderable` is `true`. The row being dragged gets the `dwui-dragging` class, and the row next to the position where it will be placed gets `dwui-drop-before` or `dwui-drop-after`.
The scrolling area has the `dwui-data-table-content` class, the controls `dwui-data-table-controls`, and the pagination `dwui-pagination`.
Header cells are sticky, so they stay visible when vertical scrolling is enabled (e.g., by setting a height in `tableStyle` or `outerStyle`).

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-border-color-data-table`                        | `#818181` (light)<br>`#5a5a5a` (dark)                               | Borders of the header and the cells. |
| `--dwui-background-data-table-header`                   | `#e8e8e8` (light)<br>`#3a3a3a` (dark)                               | Background of the header cells. |
| `--dwui-color-text-data-table-header`                   | `inherit`                                                           | Text of the header cells. |
| `--dwui-background-data-table-row-odd`                  | `#ffffff` (light)<br>`#1e1e1e` (dark)                               | Background of odd rows. |
| `--dwui-background-data-table-row-even`                 | `#f4f4f4` (light)<br>`#262626` (dark)                               | Background of even rows. |
| `--dwui-background-data-table-row-hover`                | `#e0f7fa` (light)<br>`#2f4f4f` (dark)                               | Background of a row under the pointer. |
| `--dwui-background-data-table-row-selected`             | `#fff3b0` (light)<br>`#5a4a00` (dark)                               | Background of the selected row. |
| `--dwui-opacity-data-table-row-dragging`                | `0.4`                                                               | Opacity of the row being dragged. |
| `--dwui-border-width-data-table-drop-indicator`         | `2px`                                                               | Width of the line that shows where the dragged row will be placed. |
| `--dwui-border-color-data-table-drop-indicator`         | `#1976d2` (light)<br>`#64b5f6` (dark)                               | Color of the line that shows where the dragged row will be placed. |
| `--dwui-color-text-data-table-no-data`                  | `#808080` (light)<br>`#a0a0a0` (dark)                               | Text of the row shown when there is no data. |
| `--dwui-word-break-data-table`                          | `break-all`                                                         | The `word-break` of the cells and of the header labels that wrap. With `normal`, text wraps between words, and a word longer than the column still breaks. |
| `--dwui-height-data-table-loading`                      | `120px`                                                             | Height of the area below the header that shows the loading indicator. |
| `--dwui-color-text-data-table-total-count`              | `inherit`                                                           | Text of the total count number. |
| `--dwui-font-weight-data-table-total-count`             | `bold`                                                              | Font weight of the total count number. |
| `--dwui-border-color-data-table-button`                 | `#d3d3d3` (light)<br>`#5a5a5a` (dark)                               | Border of the download buttons. |
| `--dwui-background-data-table-button`                   | `#fafafa` (light)<br>`#2a2a2a` (dark)                               | Background of the download buttons. |
| `--dwui-background-data-table-button-hover`             | `#e8e8e8` (light)<br>`#3a3a3a` (dark)                               | Background of a download button under the pointer. |
| `--dwui-color-text-data-table-button`                   | `inherit`                                                           | Text of the download buttons. |
| `--dwui-border-color-pagination-button`                 | `#d3d3d3` (light)<br>`#5a5a5a` (dark)                               | Border of the pagination buttons. |
| `--dwui-background-pagination-button`                   | `#fafafa` (light)<br>`#2a2a2a` (dark)                               | Background of the pagination buttons. |
| `--dwui-background-pagination-button-hover`             | `#46e2f7` (light)<br>`#1f7a86` (dark)                               | Background of a pagination button under the pointer. |
| `--dwui-background-pagination-button-current`           | `linear-gradient(rgba(78, 221, 231, 0.7), rgba(34, 162, 172, 0.7))` | Background of the current page link. |
| `--dwui-color-text-pagination-button`                   | `inherit`                                                           | Text of the pagination buttons. |
| `--dwui-color-text-pagination-button-current`           | `inherit`                                                           | Text of the current page link. |
| `--dwui-overlay-color-data-table-loading`               | `transparent`                                                       | Background of the area that shows the loading indicator. |
| `--dwui-size-data-table-loading-spinner`                | `40px`                                                              | Size of the default loading spinner. |
| `--dwui-border-width-data-table-loading-spinner`        | `4px`                                                               | Width of the ring of the default spinner. |
| `--dwui-border-color-data-table-loading-spinner`        | `rgba(0, 0, 0, 0.15)` (light)<br>`rgba(255, 255, 255, 0.2)` (dark)  | Color of the track of the default spinner. |
| `--dwui-border-color-data-table-loading-spinner-accent` | `rgba(47, 90, 74, 0.8)` (light)<br>`rgba(140, 200, 170, 0.8)` (dark) | Color of the moving part of the default spinner. |
| `--dwui-outline-width-focus-ring`                       | `2px`                                                               | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`                       | `Highlight`                                                         | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`                      | `2px`                                                               | Offset of the focus ring. |
