export function formatHkd(value: number | string | null | undefined) {
  return new Intl.NumberFormat("zh-HK", {
    style: "currency",
    currency: "HKD",
  }).format(Number(value ?? 0));
}
