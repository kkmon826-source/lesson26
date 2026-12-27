export async function useBrand() {
  const { data } = await useFetch<{ settings: { brand_name: string } }>("/api/site-settings");
  return computed(() => data.value?.settings.brand_name || "ShopBooks");
}
