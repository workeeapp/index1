import type { PublicUser } from "../../shared/types.ts";
import { findUserByUsername } from "../database/usersRepository.ts";
import { verifyPassword } from "./password.ts";

export async function authenticateUser(
  username: string,
  password: string,
): Promise<PublicUser | null> {
  const user = await findUserByUsername(username);

  if (!user) {
    try {
      await verifyPassword(
        password,
        "$2a$12$C6UzMDM.H6dfI/f/IKcEe.OaKqBqOqE0bQb0nQh0nQh0nQh0nQh0e",
      );
    } catch {
      // Best-effort dummy compare so missing users follow the same code path.
    }
    return null;
  }

  const matches = await verifyPassword(password, user.passwordHash);
  if (!matches) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
  };
}
