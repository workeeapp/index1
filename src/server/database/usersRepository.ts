import { pool } from "./connection.ts";

export interface UserRecord {
  id: number;
  username: string;
  passwordHash: string;
  email: string;
  createdAt: Date;
}

interface UserRow {
  id: number;
  username: string;
  password: string;
  email: string;
  created_at: Date;
}

function mapUser(row: UserRow): UserRecord {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password,
    email: row.email,
    createdAt: row.created_at,
  };
}

export async function findUserByUsername(username: string): Promise<UserRecord | null> {
  const result = await pool.query<UserRow>(
    `SELECT id, username, password, email, created_at
     FROM users
     WHERE username = $1`,
    [username],
  );

  const row = result.rows[0];
  return row ? mapUser(row) : null;
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  const result = await pool.query<UserRow>(
    `SELECT id, username, password, email, created_at
     FROM users
     WHERE id = $1`,
    [id],
  );

  const row = result.rows[0];
  return row ? mapUser(row) : null;
}
