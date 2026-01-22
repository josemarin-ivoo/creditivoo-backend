import { Router } from 'express';
import { BrandController } from './brand.controller';
import { authenticateToken } from '@middleware/AuthMiddleware';
import { tenantMiddleware } from '@middleware/TenantMiddleware';
import { branchMiddleware } from '@middleware/BranchMiddleware';

const router = Router();

router.get('/', authenticateToken, tenantMiddleware, branchMiddleware, BrandController.getAllBrands);
router.get('/:id', authenticateToken, tenantMiddleware, BrandController.getBrandById);
router.post('/', authenticateToken, tenantMiddleware, BrandController.createBrand);
router.put('/:id', authenticateToken, tenantMiddleware, BrandController.updateBrand);
router.delete('/:id', authenticateToken, tenantMiddleware, BrandController.deleteBrand);
router.delete('/soft-delete/:id', authenticateToken, tenantMiddleware, BrandController.softDeleteBrand);

export default router;