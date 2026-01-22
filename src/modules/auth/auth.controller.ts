import { Request, Response } from "express";
import { AuthService } from "./auth.service";

export class AuthController {
  public static async login(req: Request, res: Response): Promise<any> {
    const { email, password } = req.body;
    try {
      const { user, token, refreshToken } = await AuthService.login(email, password);
      res.json({ user, token, refreshToken });
    } catch (error: any) {
      console.log(error);
      res.status(401).json({ error: "Unauthorized" });
    }
  }

  public static async resetPassword(req: Request, res: Response): Promise<any> {
    try {
      const { email, newPassword } = req.body;
      if (!email || !newPassword) {
        return res
          .status(400)
          .json({ error: "Email and new password are required" });
      }
      const { user, token, refreshToken } = await AuthService.resetPassword(
        email,
        newPassword
      );
      res.json({ user, token, refreshToken });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async updateCustomerData(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const {
        email,
        name,
        lastname,
        document,
        phone,
        secondaryPhone,
        address,
      } = req.body;

      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }
      const userData = {
        name,
        lastname,
        document,
        phone,
        secondaryPhone,
        address,
      };
      const user = await AuthService.updateCustomerData(email, userData);
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async resetPasswordWithToken(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res
          .status(400)
          .json({ error: "Token and new password are required" });
      }

      const { user, token: authToken, refreshToken } =
        await AuthService.resetPasswordWithToken(token, newPassword);
      res.json({ user, token: authToken, refreshToken });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async register(req: Request, res: Response): Promise<any> {
    try {
      const { tenantId } = req.query;
      const { user, token, refreshToken } = await AuthService.register(req.body, Number(tenantId));
      res.json({ user, token, refreshToken });
    } catch (error: any) {
      console.log(error);
      res.status(400).json({ error: error.message });
    }
  }

  public static async forgotPassword(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const { email } = req.body;
      const user = await AuthService.forgotPassword(email);
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async forgotPasswordOtp(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const { email } = req.body;
      const result = await AuthService.forgotPasswordOtp(email);
      res.json(result);
    } catch (error: any) {
      // Return 429 for cooldown errors
      if (error.message?.includes("espera")) {
        res.status(429).json({ error: error.message });
      } else {
        res.status(400).json({ error: error.message });
      }
    }
  }

  public static async resetPasswordWithOtp(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const { email, otpCode, newPassword } = req.body;

      if (!email || !otpCode || !newPassword) {
        return res.status(400).json({
          error: "Email, OTP code, and new password are required",
        });
      }

      const { user, token: authToken, refreshToken } =
        await AuthService.resetPasswordWithOtp(email, otpCode, newPassword);
      res.json({ user, token: authToken, refreshToken });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async getMe(req: Request, res: Response): Promise<void> {
    const request = req as any;
    const userId = request.user.id;
    if (userId) {
      const user = await AuthService.getMe(userId);
      res.json(user);
    } else {
      res.status(404).json({ error: "User not found" });
    }
  }

  public static async changePassword(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const request = req as any;
      const userId = request.user.id;

      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          error: "Current password and new password are required",
        });
      }

      const result = await AuthService.changePassword(
        userId,
        currentPassword,
        newPassword
      );

      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async completeRegistration(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const request = req as any;
      const userId = request.user.id;

      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { password, confirmationPassword, name, lastname, document } =
        req.body;

      if (!password || !confirmationPassword || !name || !lastname || !document) {
        return res.status(400).json({
          error: "All fields are required: password, confirmationPassword, name, lastname, document",
        });
      }

      const result = await AuthService.completeRegistration(userId, {
        password,
        confirmationPassword,
        name,
        lastname,
        document,
      });

      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async updateProfile(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const request = req as any;
      const userId = request.user.id;

      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const result = await AuthService.updateProfile(userId, req.body);

      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async refreshToken(
    req: Request,
    res: Response
  ): Promise<any> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({ error: "Refresh token is required" });
      }

      const result = await AuthService.refreshToken(refreshToken);

      res.json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  }
}
