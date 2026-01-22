import { Request, Response, NextFunction } from "express";
import moment from "moment-timezone";

export const TimeZoneMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const originalJson = res.json.bind(res); // ✅ Mantiene el contexto correcto

  const isDateLike = (value: any): boolean => {
    return (
      typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/.test(value)
    );
  };

  const convertToEST = (obj: any): any => {
    if (Array.isArray(obj)) {
      return obj.map(convertToEST);
    }

    if (obj !== null && typeof obj === "object") {
      const newObj: any = {};
      for (const key in obj) {
        const value = obj[key];

        if (value instanceof Date || isDateLike(value)) {
          const estDate = moment(value).tz("America/New_York").toISOString();
          newObj[key] = estDate;
        } else {
          newObj[key] = convertToEST(value);
        }
      }
      return newObj;
    }

    return obj;
  };

  res.json = function (data: any) {
    const dataWithEST = convertToEST(data);
    return originalJson(dataWithEST); // ✅ Usamos el json original correctamente
  };

  next();
};
