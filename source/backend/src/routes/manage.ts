import { Router, Request, Response } from 'express';
import pool from '../config/db';
import { requireAdmin, requireAuth } from '../controllers/requireAuth';

const router = Router();

router.delete(
  '/deleteCategory/:categoryId',
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const categoryId = Number(req.params.categoryId);
    if (!Number.isSafeInteger(categoryId) || categoryId < 1) {
      res.status(400).json({ error: 'Invalid category ID' });
      return;
    }

    try {
      const result = await pool.query(
        `DELETE FROM categories
         WHERE category_id = $1
         RETURNING category_id`,
        [categoryId],
      );

      if (result.rowCount === 0) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }

      res.json({ category_id: categoryId });
    } catch (error) {
      console.error('Category deletion failed:', error);
      res.status(500).json({ error: 'Failed to delete category' });
    }
  },
);

router.put(
  '/updateCategory/:categoryId',
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const categoryId = Number(req.params.categoryId);
    const body = req.body as Record<string, unknown> | null;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const description =
      typeof body?.description === 'string' ? body.description.trim() : '';

    if (
      !Number.isSafeInteger(categoryId) ||
      categoryId < 1 ||
      !name ||
      name.length > 100 ||
      (body?.description !== undefined && typeof body.description !== 'string') ||
      description.length > 2000
    ) {
      res.status(400).json({ error: 'Provide a valid category ID, name, and description' });
      return;
    }

    try {
      const result = await pool.query(
        `UPDATE categories
         SET name = $1, description = $2
         WHERE category_id = $3
         RETURNING category_id, name, description`,
        [name, description || null, categoryId],
      );

      if (result.rowCount === 0) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        res.status(409).json({ error: 'A category with this name already exists' });
        return;
      }

      console.error('Category update failed:', error);
      res.status(500).json({ error: 'Failed to update category' });
    }
  },
);

export default router;
