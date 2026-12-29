/** Separate cached private data by verified signed-in account. */
export function accountQueryKey(userId: string, resource: "role" | "bookings" | "gallery" | "my-bookings") {
  return ["account", userId, resource] as const;
}
