const cloudinary = require('cloudinary').v2;
const fs = require('fs');

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      !process.env.CLOUDINARY_CLOUD_NAME.startsWith('your_')
  );

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const uploadToCloudinary = async (filePath, folder = 'nexcart/products') => {
  if (!isCloudinaryConfigured()) {
    // Fallback to local uploaded path served statically from /uploads
    const filename = filePath.split('/').pop();
    return {
      url: `/uploads/${filename}`,
      publicId: `local:${filename}`,
    };
  }

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }],
    });
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (err) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw err;
  }
};

const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return;
  if (publicId.startsWith('local:')) {
    const filename = publicId.replace('local:', '');
    const path = require('path');
    const localPath = path.join(__dirname, '..', 'uploads', filename);
    if (fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
    return;
  }
  if (!isCloudinaryConfigured()) return;
  await cloudinary.uploader.destroy(publicId);
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary,
};
