import { LockeableRegisteredDevice } from "@prisma/client";
import prisma from "../../prisma/client";

export class LockeableRegisteredDeviceRepository {
  static async createLockeableRegisteredDevice(
    registeredDeviceId: number
  ): Promise<LockeableRegisteredDevice> {
    try {
      return await prisma.lockeableRegisteredDevice.create({
        data: { registeredDeviceId },
      });
    } catch (error) {
      console.error(error);
      throw new Error("Error creating lockeable registered device");
    }
  }
}
