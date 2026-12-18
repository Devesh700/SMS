import { Request, Response, NextFunction } from "express";
import { authService } from "./auth.service";

function getCookieOptions(maxAge?: number) {
  const isProd = process.env.NODE_ENV === "production";
  const sameSiteEnv = process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none" | undefined;
  const sameSite: "lax" | "strict" | "none" = sameSiteEnv || (isProd ? "none" : "lax");
  return {
    httpOnly: true,
    secure: isProd || sameSite === "none",
    sameSite,
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { schoolCode, email, password } = req.body;
      const result = await authService.login(schoolCode, email, password);

      res.cookie("accessToken", result.accessToken, getCookieOptions(15 * 60 * 1000));
      res.cookie("refreshToken", result.refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;
      const result = await authService.refreshToken(refreshToken);

      res.cookie("accessToken", result.accessToken, getCookieOptions(15 * 60 * 1000));
      res.cookie("refreshToken", result.refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.user?.id) {
        await authService.logout(req.user.id);
      }

      const clearOpts = getCookieOptions();
      res.clearCookie("accessToken", clearOpts);
      res.clearCookie("refreshToken", clearOpts);

      res.json({
        success: true,
        data: { message: "Logged out successfully" },
      });
    } catch (err) {
      next(err);
    }
  }

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getCurrentUser(req.user!.id);
      res.json({
        success: true,
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }

  async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, role } = req.body;
      const user = await authService.createUser(req.tenant!.schoolId, email, password, role);

      res.status(201).json({
        success: true,
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
