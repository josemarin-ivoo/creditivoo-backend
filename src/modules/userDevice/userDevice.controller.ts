import { Request, Response } from "express";
import { UserDeviceService } from "./userDevice.service";



export class UserDeviceController {
  public static async createUserDevice(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const newUserDevice = await UserDeviceService.createUserDevice(req.body);
      res.status(201).json(newUserDevice);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  public static async deleteUserDevice(
    req: Request,
    res: Response
  ): Promise<any> {
    const { uniqueAndroId } = req.params;
    try {
      const deletedDevice =
        await UserDeviceService.deleteUserDevice(uniqueAndroId);
      if (!deletedDevice) {
        return res.status(404).json({ message: "User device not found" });
      }
      res.status(200).json({ message: "User device deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
