import type { ComputedRef, InjectionKey, Ref, Slot } from 'vue';

/** タブの見出しの状態 */
export type TabContentStatus = 'warn' | 'error';

/** タブの見出しに表示するバッジの指定 */
export interface TabBadgeOptions {
  /** バッジに表示する数値 */
  value: number;
  /** trueの場合、0のときもバッジを表示する */
  showZero?: boolean;
  /** 表示する数値の上限。超えた場合は「99+」のように上限の値に+を付けて表示する */
  max?: number;
}

/**
 * TabGroupからTabContentへ渡す状態
 * TabGroupとTabContentの間だけで使い、利用側には公開しない
 */
export interface TabGroupContext {
  /** 見出しと中身の id の接頭辞。aria-controls / aria-labelledby で結び付けるのに使う */
  groupName: string;
  /** 選択中のタブのtabId */
  activeTabId: ComputedRef<string | undefined>;
  /** TabGroupがマウント済みか */
  mounted: Ref<boolean>;
  /** TabGroupの#loadingスロット。未指定ならTabContentは既定の読み込み中表示を出す */
  loadingSlot: () => Slot | undefined;
}

export const tabGroupContextKey: InjectionKey<TabGroupContext> = Symbol('dwui-tab-group');
