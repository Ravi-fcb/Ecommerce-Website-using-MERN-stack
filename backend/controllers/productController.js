const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

const parseJsonField = (value, fallback) => {
  if (!value) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

exports.getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    minPrice,
    maxPrice,
    inStock,
    featured,
    sort = 'newest',
    page = 1,
    limit = 12,
    includeInactive,
  } = req.query;

  const filter = {};
  if (!(includeInactive === 'true' && req.user?.role === 'admin')) {
    filter.isActive = true;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { sku: regex }, { tags: regex }];
  }

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase() }).select('_id');
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        return res.json({
          success: true,
          products: [],
          pagination: { total: 0, page: 1, pages: 0, limit: Number(limit) },
        });
      }
    }
  }

  if (minPrice !== undefined && minPrice !== '') {
    filter.price = { ...filter.price, $gte: Number(minPrice) };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    filter.price = { ...filter.price, $lte: Number(maxPrice) };
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { averageRating: -1, numReviews: -1 },
    bestselling: { soldCount: -1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      limit: limitNum,
    },
  });
});

exports.getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };

  const product = await Product.findOne(query).populate('category', 'name slug').lean();

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found.',
    });
  }

  const relatedProducts = await Product.find({
    _id: { $ne: product._id },
    category: product.category?._id || product.category,
    isActive: true,
  })
    .populate('category', 'name slug')
    .sort({ soldCount: -1 })
    .limit(4)
    .lean();

  res.json({
    success: true,
    product,
    relatedProducts,
  });
});

exports.createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    sku,
    brand,
    category,
    description,
    price,
    originalPrice,
    stock,
    lowStockThreshold,
    isFeatured,
    isActive,
    specifications,
    imageUrls,
    tags,
  } = req.body;

  const baseSlug = slugify(name);
  const existingSlug = await Product.findOne({ slug: baseSlug });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const uploadedImages = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadToCloudinary(file.path, 'nexcart/products');
      uploadedImages.push({ ...uploaded, alt: name });
    }
  }

  const parsedUrls = parseJsonField(imageUrls, []);
  if (Array.isArray(parsedUrls)) {
    for (const url of parsedUrls) {
      if (typeof url === 'string' && url.trim()) {
        uploadedImages.push({ url: url.trim(), publicId: '', alt: name });
      }
    }
  } else if (typeof imageUrls === 'string' && imageUrls.trim()) {
    uploadedImages.push({ url: imageUrls.trim(), publicId: '', alt: name });
  }

  const parsedSpecs = parseJsonField(specifications, []);
  const parsedTags = parseJsonField(tags, []);

  const product = await Product.create({
    name,
    slug,
    sku: sku.toUpperCase(),
    brand,
    category,
    description,
    price: Number(price),
    originalPrice: Number(originalPrice || price),
    stock: Number(stock || 0),
    lowStockThreshold: Number(lowStockThreshold || 5),
    isFeatured: isFeatured === 'true' || isFeatured === true,
    isActive: isActive !== undefined ? isActive === 'true' || isActive === true : true,
    images: uploadedImages,
    specifications: Array.isArray(parsedSpecs) ? parsedSpecs : [],
    tags: Array.isArray(parsedTags) ? parsedTags : [],
  });

  const populated = await product.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product: populated,
  });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  const {
    name,
    sku,
    brand,
    category,
    description,
    price,
    originalPrice,
    stock,
    lowStockThreshold,
    isFeatured,
    isActive,
    specifications,
    removePublicIds,
    keepImages,
    imageUrls,
    tags,
  } = req.body;

  if (name !== undefined) product.name = name;
  if (sku !== undefined) product.sku = sku.toUpperCase();
  if (brand !== undefined) product.brand = brand;
  if (category !== undefined) product.category = category;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (originalPrice !== undefined) product.originalPrice = Number(originalPrice);
  if (stock !== undefined) product.stock = Number(stock);
  if (lowStockThreshold !== undefined) product.lowStockThreshold = Number(lowStockThreshold);
  if (isFeatured !== undefined) {
    product.isFeatured = isFeatured === 'true' || isFeatured === true;
  }
  if (isActive !== undefined) {
    product.isActive = isActive === 'true' || isActive === true;
  }
  if (specifications !== undefined) {
    const parsedSpecs = parseJsonField(specifications, []);
    if (Array.isArray(parsedSpecs)) product.specifications = parsedSpecs;
  }
  if (tags !== undefined) {
    const parsedTags = parseJsonField(tags, []);
    if (Array.isArray(parsedTags)) product.tags = parsedTags;
  }

  // Handle explicit image deletions
  const toRemove = parseJsonField(removePublicIds, []);
  if (Array.isArray(toRemove) && toRemove.length > 0) {
    for (const pubId of toRemove) {
      await deleteFromCloudinary(pubId);
    }
    product.images = product.images.filter((img) => !toRemove.includes(img.publicId));
  }

  if (keepImages !== undefined) {
    const parsedKeep = parseJsonField(keepImages, []);
    if (Array.isArray(parsedKeep)) {
      const keepUrls = new Set(parsedKeep.map((i) => (typeof i === 'string' ? i : i.url)));
      const removed = product.images.filter((img) => !keepUrls.has(img.url));
      for (const img of removed) {
        if (img.publicId) await deleteFromCloudinary(img.publicId);
      }
      product.images = product.images.filter((img) => keepUrls.has(img.url));
    }
  }

  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await uploadToCloudinary(file.path, 'nexcart/products');
      product.images.push({ ...uploaded, alt: product.name });
    }
  }

  const parsedUrls = parseJsonField(imageUrls, []);
  if (Array.isArray(parsedUrls)) {
    for (const url of parsedUrls) {
      if (typeof url === 'string' && url.trim()) {
        if (!product.images.some((i) => i.url === url.trim())) {
          product.images.push({ url: url.trim(), publicId: '', alt: product.name });
        }
      }
    }
  }

  await product.save();
  const populated = await product.populate('category', 'name slug');

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product: populated,
  });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  for (const img of product.images) {
    if (img.publicId) {
      await deleteFromCloudinary(img.publicId);
    }
  }

  await product.deleteOne();

  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});
