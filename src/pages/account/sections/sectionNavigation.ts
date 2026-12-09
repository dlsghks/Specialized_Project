export const path = (section?: string) => section && section !== "home" ? `/mypage?section=${section}` : "/mypage";
export const sortItems = <T extends {date?: string}>(items: readonly T[], oldest: boolean) =>
    [...items].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") * (oldest ? 1 : -1));
export const shortDate = (value?: string) => value?.slice(0, 10).replaceAll("-", ".") ?? "";
