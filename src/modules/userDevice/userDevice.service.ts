import { DeviceModel } from "@models/DeviceModel";
import { UserDeviceModel } from "@models/UserDeviceModel";
import { UserModel } from "@models/UserModel";

const userDeviceModel = new UserDeviceModel();
const userModel = new UserModel();
const deviceModel = new DeviceModel();
export class UserDeviceService {
  static async getUserDevices(userId: number) {
    return userDeviceModel.getUserDevices(userId);
  }

  // static async getUserDeviceById(userId: number, deviceId: number) {
  //     return userDeviceModel.getUserDeviceById(userId, deviceId);
  // }

  static async createUserDevice({
    userId,
    deviceId,
    uniqueAndroId,
  }: {
    userId: number;
    deviceId: number;
    uniqueAndroId: string;
  }) {
    const user = await userModel.getUserById(userId);
    if (!user) {
      throw new Error("User not found");
    }
    const device = await deviceModel.getDeviceById(deviceId);
    if (!device) {
      throw new Error("Device not found");
    }
    // if uniqueAndroId already exists, throw error
    const existingUserDeviceByUniqueAndroId =
      await userDeviceModel.getUserDeviceByUniqueAndroId(uniqueAndroId);
    if (existingUserDeviceByUniqueAndroId) {
      throw new Error("User device already registered");
    }
    return userDeviceModel.createUserDevice(userId, deviceId, uniqueAndroId);
  }

  static async deleteUserDevice(uniqueAndroId: string) {
    return userDeviceModel.deleteUserDevice(uniqueAndroId);
  }
}
