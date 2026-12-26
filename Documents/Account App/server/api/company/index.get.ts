export default defineEventHandler(async (event) => {
  return requireCompany(event);
});
