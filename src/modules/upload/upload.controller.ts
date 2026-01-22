import { Request, Response } from "express";
import { UploadService } from "./upload.service";
import { BrandRepository } from "../brand/brand.repository";
import { CategoryRepository } from "../category/category.repository";
import { ProductRepository } from "../product/product.repository";
import { UserRepository } from "../user/user.repository";
import { SubCategoryRepository } from "../subCategory/subCategory.repository";



async function updateResourceWithImage(
  resourceType: string,
  resourceId: number,
  imageUrl: string,
  imagePath: string
): Promise<void> {
  switch (resourceType.toLowerCase()) {
    case "brand":
      await BrandRepository.updateBrand(resourceId, { imageUrl, imagePath });
      break;
    case "category":
      await CategoryRepository.updateCategory(resourceId, { imageUrl, imagePath });
      break;
    case "sub_category":
      await SubCategoryRepository.updateSubCategory(resourceId, { imageUrl, imagePath });
      break;
    case "user":
      await UserRepository.updateUser(resourceId, { imageUrl, imagePath });
      break;
    case "user_document":
      await UserRepository.updateUser(resourceId, {
        documentImgUrl: imageUrl,
        documentImgPath: imagePath,
      });
      break;

    default:
      throw new Error(`Unsupported resource type: ${resourceType}`);
  }
}

export class UploadController {
  public static async uploadResourceFile(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ error: "No file uploaded" });
        return;
      }

      const tenantId = req.query.tenantId;
      const { resourceType, resourceId } = req.body;
      const request = req as any;
      const userId = request.user?.id;

      if (!resourceType || !resourceId) {
        res
          .status(400)
          .json({ error: "resourceType and resourceId are required" });
        return;
      }

      console.log("resourceType:", resourceType);
      console.log("resourceId:", resourceId);

      // Prepare file data - check if we need base64 conversion
      const fileData = {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        buffer: req.file.buffer, // Use buffer directly instead of base64
      };

      console.log("fileData:", fileData);
      const uploadResult = await UploadService.createUpload(
        fileData,
        userId,
        Number(tenantId),
        resourceType
      );

      await updateResourceWithImage(
        resourceType,
        Number(resourceId),
        uploadResult.url,
        uploadResult.path
      );

      console.log("uploadResult:", uploadResult);

      res.json({
        success: true,
        upload: uploadResult,
        message: `${resourceType} image uploaded successfully`,
      });
    } catch (error: any) {
      console.error("Error uploading resource file:", error);
      res.status(500).json({ error: error.message });
    }
  }
}
