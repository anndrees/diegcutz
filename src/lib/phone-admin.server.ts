// Gate for the phone app's management operations: the role comes from the database for the session's user.
import { apiError } from "./api-route";
import { isAdminUser } from "./admin-caller.server";

export async function requireAdmin(userId: string): Promise<void> {
  if (!(await isAdminUser(userId))) throw apiError(403, "No tienes permiso para esta acción.");
}
