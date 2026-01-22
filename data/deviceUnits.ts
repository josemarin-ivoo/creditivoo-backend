import { InventoryStatus } from "@prisma/client";

// gnnerate random string
export const randomIMEI = () => {
    let result = '';
    const characters = '0123456789';
    for (let i = 0; i < 15; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  }


  export const randomAndroidId = () => {
    let result = '';
    const characters = '0123456789abcdef';
    for (let i = 0; i < 16; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  }

  export const getRandomStatus = () => {
    const status = [InventoryStatus.IN_STOCK, InventoryStatus.SOLD, InventoryStatus.RESERVED, InventoryStatus.MAINTENANCE];
    return status[Math.floor(Math.random() * status.length)];
  }

  export const getRandomSerialNumber = () => {
    let result = '';
    const characters = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let i = 0; i < 10; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  }


 
