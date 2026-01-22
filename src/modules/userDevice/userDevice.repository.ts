import prisma from "../../prisma/client";

export class UserDeviceRepository {
  static async getUserDevices(userId: number) {
    return prisma.userDevice.findMany({
      where: {
        userId,
      },
      include: {
        device: true,
      },
    });
  }

  //TODO : Fix this error :  Object literal may only specify known properties, and 'userId_deviceId' does not exist in type 'UserDeviceWhereUniqueInput
  // async getUserDeviceById(userId: number, deviceId: number) {
  //     return prisma.userDevice.findUnique({
  //         where: {
  //             userId_deviceId: {
  //                 userId,
  //                 deviceId
  //             }
  //         },
  //         include: {
  //             device: true
  //         }
  //     });
  // }

  static async getUserDeviceByUniqueAndroId(uniqueAndroId: string) {
    return prisma.userDevice.findUnique({
      where: {
        uniqueAndroId,
      },
      include: {
        user: {
          include: {
            role: true,
          },
        }, // Incluimos la información del usuario
      },
    });
  }

  static async createUserDevice(
    userId: number,
    deviceId: number,
    uniqueAndroId: string
  ) {
    return prisma.userDevice.create({
      data: {
        userId,
        deviceId,
        uniqueAndroId,
      },
    });
  }

  static async deleteUserDevice(uniqueAndroId: string) {
    return prisma.userDevice.delete({
      where: {
        uniqueAndroId,
      },
    });
  }
}
