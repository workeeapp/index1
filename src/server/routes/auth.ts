import { Router } from "express";
import { authenticateUser } from "../auth/authService.ts";
import {
  createAuthenticatedSession,
  destroySession,
  isAuthenticatedSession,
} from "../auth/session.ts";
import { AppError, loginSchema } from "../errors.ts";
import { requireAuth } from "../middleware/requireAuth.ts";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, "Username and password are required");
    }

    const user = await authenticateUser(parsed.data.username, parsed.data.password);
    if (!user) {
      throw new AppError(401, "Invalid username or password");
    }

    await createAuthenticatedSession(req, user);

    res.status(200).json({
      authenticated: true,
      user,
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", (req, res) => {
  if (!isAuthenticatedSession(req) || !req.session.userId || !req.session.username) {
    res.status(200).json({ authenticated: false });
    return;
  }

  res.status(200).json({
    authenticated: true,
    user: {
      id: req.session.userId,
      username: req.session.username,
    },
  });
});

authRouter.post("/logout", requireAuth, async (req, res, next) => {
  try {
    await destroySession(req);
    res.clearCookie("sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: req.secure,
    });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
});
