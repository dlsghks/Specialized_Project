import type { ReactNode } from "react";
import type { AccountEntry, AccountList } from "../../../data/accountActivity";

export type Action = { title: string; label?: string; text: string; run: () => void | Promise<void>; danger?: boolean };
export type Editor = { title: string; list: AccountList; fields: readonly string[]; entry?: AccountEntry; fixedId?: string };

export type ConfirmRemove = (name: AccountList, entry: AccountEntry) => void;
export type EditEntry = (title: string, name: AccountList, fields: readonly string[], entry?: AccountEntry, fixedId?: string) => void;
export type RenderPage = <T>(entries: readonly T[], pageSize: number, label: string, render: (entries: T[]) => ReactNode) => ReactNode;
export type RenderTabs = (values: readonly string[], selected?: string, labels?: Readonly<Record<string, string>>) => ReactNode;
