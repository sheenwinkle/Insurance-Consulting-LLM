import express from 'express';
import multer from 'multer';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticateProvider } from '../middleware/providerAuth.js';
import db from '../db/database.js';
import { AppError } from '../middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for CSV file upload
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV file upload is supported'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Create new insurance product (only accessible by insurance providers)
router.post('/products', authenticateProvider, async (req, res, next) => {
  try {
    const {
      name,
      provider,
      type,
      basePremium,
      minAge,
      maxAge,
      coverageHospital,
      coverageExtras,
      coverageDental,
      coverageOptical,
      coveragePhysio,
      excessAmount,
      annualLimit,
      studentDiscount,
      familyDiscount,
      description,
      features
    } = req.body;

    // Validate required fields
    if (!name || !provider || !type || basePremium === undefined) {
      throw new AppError('Product name, provider, type, and base premium are required', 400);
    }

    // Convert features to JSON string
    const featuresJson = Array.isArray(features) ? JSON.stringify(features) : features;

    // Get current provider ID
    const providerId = req.provider.id;
    console.log('[DEBUG] Creating product with provider_id:', providerId);

    // Insert new product
    const result = db.prepare(`
      INSERT INTO insurance_products (
        name, provider, provider_id, type, base_premium, min_age, max_age,
        coverage_hospital, coverage_extras, coverage_dental, coverage_optical, coverage_physio,
        excess_amount, annual_limit, student_discount, family_discount,
        description, features
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      provider,
      providerId || null,
      type,
      basePremium,
      minAge || null,
      maxAge || null,
      coverageHospital ? 1 : 0,
      coverageExtras ? 1 : 0,
      coverageDental ? 1 : 0,
      coverageOptical ? 1 : 0,
      coveragePhysio ? 1 : 0,
      excessAmount || 0,
      annualLimit || null,
      studentDiscount || 0,
      familyDiscount || 0,
      description || null,
      featuresJson || null
    );

    // Get newly created product
    const newProduct = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({
      success: true,
      message: 'Insurance product created successfully',
      data: newProduct
    });
  } catch (error) {
    next(error);
  }
});

// Get all products created by current provider
router.get('/products', authenticateProvider, (req, res, next) => {
  try {
    // Get current provider ID
    const providerId = req.provider.id;
    console.log('[DEBUG] Fetching products for provider_id:', providerId);

    // Query all products from this provider (by provider_id)
    const products = db.prepare('SELECT * FROM insurance_products WHERE provider_id = ? ORDER BY created_at DESC').all(providerId);
    console.log('[DEBUG] Found products:', products.length);

    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
});

// Update product information
router.put('/products/:id', authenticateProvider, async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      provider,
      type,
      basePremium,
      minAge,
      maxAge,
      coverageHospital,
      coverageExtras,
      coverageDental,
      coverageOptical,
      coveragePhysio,
      excessAmount,
      annualLimit,
      studentDiscount,
      familyDiscount,
      description,
      features
    } = req.body;

    // Verify product exists
    const existingProduct = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(id);
    if (!existingProduct) {
      throw new AppError('Product does not exist', 404);
    }

    // Convert features to JSON string
    const featuresJson = Array.isArray(features) ? JSON.stringify(features) : features;

    // Update product
    db.prepare(`
      UPDATE insurance_products SET
        name = ?, provider = ?, type = ?, base_premium = ?, min_age = ?, max_age = ?,
        coverage_hospital = ?, coverage_extras = ?, coverage_dental = ?, coverage_optical = ?, coverage_physio = ?,
        excess_amount = ?, annual_limit = ?, student_discount = ?, family_discount = ?,
        description = ?, features = ?
      WHERE id = ?
    `).run(
      name,
      provider,
      type,
      basePremium,
      minAge || null,
      maxAge || null,
      coverageHospital ? 1 : 0,
      coverageExtras ? 1 : 0,
      coverageDental ? 1 : 0,
      coverageOptical ? 1 : 0,
      coveragePhysio ? 1 : 0,
      excessAmount || 0,
      annualLimit || null,
      studentDiscount || 0,
      familyDiscount || 0,
      description || null,
      featuresJson || null,
      id
    );

    // Get updated product
    const updatedProduct = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(id);

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    });
  } catch (error) {
    next(error);
  }
});

// Delete product
router.delete('/products/:id', authenticateProvider, (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify product exists
    const existingProduct = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(id);
    if (!existingProduct) {
      throw new AppError('Product does not exist', 404);
    }

    // Delete product
    db.prepare('DELETE FROM insurance_products WHERE id = ?').run(id);

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Download CSV template
router.get('/template', (req, res) => {
  const templatePath = path.join(__dirname, '..', '..', 'public', 'insurance_products_template.csv');
  res.download(templatePath, 'insurance_products_template.csv');
});

// CSV bulk upload products
router.post('/bulk-upload', authenticateProvider, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('Please upload a CSV file', 400);
    }

    const providerId = req.provider.id;
    const results = [];
    const errors = [];

    // Convert buffer to stream
    const bufferStream = Readable.from(req.file.buffer);

    // Parse CSV
    const products = [];

    await new Promise((resolve, reject) => {
      bufferStream
        .pipe(csvParser())
        .on('data', (row) => {
          products.push(row);
        })
        .on('end', resolve)
        .on('error', reject);
    });

    console.log(`[CSV Upload] Received ${products.length} products from provider ${providerId}`);

    // Validate and insert each product
    for (let i = 0; i < products.length; i++) {
      const row = products[i];
      const rowNumber = i + 2; // +2 because: +1 for header, +1 for 1-based indexing

      try {
        // Validate required fields
        if (!row.name || !row.provider || !row.type || !row.basePremium) {
          throw new Error(`Row ${rowNumber}: Missing required fields (name, provider, type, basePremium)`);
        }

        // Validate type
        const validTypes = ['Hospital', 'Extras', 'Combined'];
        if (!validTypes.includes(row.type)) {
          throw new Error(`Row ${rowNumber}: Type must be Hospital, Extras, or Combined`);
        }

        // Validate numeric value
        const basePremium = parseFloat(row.basePremium);
        if (isNaN(basePremium) || basePremium < 0) {
          throw new Error(`Row ${rowNumber}: Base premium must be a positive number`);
        }

        // Parse features (separated by |)
        const features = row.features ? row.features.split('|').map(f => f.trim()).filter(f => f) : [];
        const featuresJson = features.length > 0 ? JSON.stringify(features) : null;

        // Insert product
        const result = db.prepare(`
          INSERT INTO insurance_products (
            name, provider, provider_id, type, base_premium, min_age, max_age,
            coverage_hospital, coverage_extras, coverage_dental, coverage_optical, coverage_physio,
            excess_amount, annual_limit, student_discount, family_discount,
            description, features
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          row.name,
          row.provider,
          providerId,
          row.type,
          basePremium,
          row.minAge ? parseInt(row.minAge) : null,
          row.maxAge ? parseInt(row.maxAge) : null,
          row.coverageHospital === '1' || row.coverageHospital === 'true' ? 1 : 0,
          row.coverageExtras === '1' || row.coverageExtras === 'true' ? 1 : 0,
          row.coverageDental === '1' || row.coverageDental === 'true' ? 1 : 0,
          row.coverageOptical === '1' || row.coverageOptical === 'true' ? 1 : 0,
          row.coveragePhysio === '1' || row.coveragePhysio === 'true' ? 1 : 0,
          row.excessAmount ? parseFloat(row.excessAmount) : 0,
          row.annualLimit ? parseFloat(row.annualLimit) : null,
          row.studentDiscount ? parseFloat(row.studentDiscount) : 0,
          row.familyDiscount ? parseFloat(row.familyDiscount) : 0,
          row.description || null,
          featuresJson
        );

        results.push({
          row: rowNumber,
          name: row.name,
          success: true,
          id: result.lastInsertRowid
        });

      } catch (error) {
        errors.push({
          row: rowNumber,
          name: row.name || 'Unknown',
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      message: `Successfully imported ${results.length} products, ${errors.length} failed`,
      data: {
        total: products.length,
        successful: results.length,
        failed: errors.length,
        results,
        errors
      }
    });

  } catch (error) {
    next(error);
  }
});

export default router;
