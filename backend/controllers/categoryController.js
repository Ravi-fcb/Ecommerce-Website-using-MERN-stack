const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

exports.getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };

  const categories = await Category.find(filter)
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', productCount: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.productCount]));

  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description, displayOrder, imageUrl, isActive } = req.body;
  const slug = slugify(name);

  const existing = await Category.findOne({ $or: [{ name }, { slug }] });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'A category with this name already exists.',
    });
  }

  let image = { url: imageUrl || '', publicId: '' };
  if (req.file) {
    image = await uploadToCloudinary(req.file.path, 'nexcart/categories');
  }

  const category = await Category.create({
    name,
    slug,
    description: description || '',
    displayOrder: Number(displayOrder) || 0,
    isActive: isActive !== undefined ? isActive === 'true' || isActive === true : true,
    image,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found.' });
  }

  const { name, description, displayOrder, imageUrl, isActive } = req.body;

  if (name) {
    category.name = name;
    category.slug = slugify(name);
  }
  if (description !== undefined) category.description = description;
  if (displayOrder !== undefined) category.displayOrder = Number(displayOrder) || 0;
  if (isActive !== undefined) {
    category.isActive = isActive === 'true' || isActive === true;
  }

  if (req.file) {
    if (category.image?.publicId) {
      await deleteFromCloudinary(category.image.publicId);
    }
    category.image = await uploadToCloudinary(req.file.path, 'nexcart/categories');
  } else if (imageUrl !== undefined) {
    category.image = { url: imageUrl, publicId: '' };
  }

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: 'Category not found.' });
  }

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete category with ${productCount} assigned product(s). Reassign them first.`,
    });
  }

  if (category.image?.publicId) {
    await deleteFromCloudinary(category.image.publicId);
  }
  await category.deleteOne();

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
