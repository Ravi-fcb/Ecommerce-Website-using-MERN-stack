const Address = require('../models/Address');
const asyncHandler = require('../utils/asyncHandler');

exports.getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  res.json({ success: true, addresses });
});

exports.createAddress = asyncHandler(async (req, res) => {
  const { label, fullName, phone, street, apartment, city, state, postalCode, country, isDefault } =
    req.body;

  const existingCount = await Address.countDocuments({ user: req.user._id });
  const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    user: req.user._id,
    label: label || 'Home',
    fullName,
    phone,
    street,
    apartment: apartment || '',
    city,
    state,
    postalCode,
    country: country || 'India',
    isDefault: shouldBeDefault,
  });

  res.status(201).json({
    success: true,
    message: 'Address saved successfully.',
    address,
  });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    return res.status(404).json({ success: false, message: 'Address not found.' });
  }

  const fields = ['label', 'fullName', 'phone', 'street', 'apartment', 'city', 'state', 'postalCode', 'country'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      address[field] = req.body[field];
    }
  }

  if (req.body.isDefault === true) {
    await Address.updateMany(
      { user: req.user._id, _id: { $ne: address._id } },
      { $set: { isDefault: false } }
    );
    address.isDefault = true;
  }

  await address.save();

  res.json({
    success: true,
    message: 'Address updated successfully.',
    address,
  });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) {
    return res.status(404).json({ success: false, message: 'Address not found.' });
  }

  const wasDefault = address.isDefault;
  await address.deleteOne();

  if (wasDefault) {
    const nextAddr = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (nextAddr) {
      nextAddr.isDefault = true;
      await nextAddr.save();
    }
  }

  res.json({
    success: true,
    message: 'Address deleted successfully.',
  });
});
