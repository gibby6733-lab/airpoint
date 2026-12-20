/** Owner-only check shared by middleware and server actions. Fails closed. */
export function isOwner(userId: string | undefined | null, ownerId = process.env.OWNER_USER_ID): boolean {
  return !!userId && !!ownerId && userId === ownerId;
}
