export function roundMoney(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function money(value: number | string | null | undefined) {
  return roundMoney(Number(value ?? 0));
}

export function formatHkd(value: number | string | null | undefined) {
  return new Intl.NumberFormat("zh-HK", {
    style: "currency",
    currency: "HKD",
  }).format(money(value));
}
