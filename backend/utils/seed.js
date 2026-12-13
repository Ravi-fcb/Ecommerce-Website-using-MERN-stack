require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Address = require('../models/Address');
const Payment = require('../models/Payment');
const slugify = require('../utils/slugify');

const categoriesData = [
  {
    name: 'Electronics',
    description: 'High-performance tablets, mirrorless cameras, monitors, and smart computing devices.',
    displayOrder: 1,
    image: {
      url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
      publicId: '',
    },
  },
  {
    name: 'Audio & Wearables',
    description: 'Studio headphones, portable speakers, and titanium smartwatches built for clarity.',
    displayOrder: 2,
    image: {
      url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      publicId: '',
    },
  },
  {
    name: 'Fashion & Footwear',
    description: 'Engineered performance sneakers, polarized eyewear, and contemporary wardrobe essentials.',
    displayOrder: 3,
    image: {
      url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
      publicId: '',
    },
  },
  {
    name: 'Home & Workspace',
    description: 'Ergonomic seating, mechanical keyboards, and minimalist architectural lighting.',
    displayOrder: 4,
    image: {
      url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
      publicId: '',
    },
  },
  {
    name: 'Bags & Accessories',
    description: 'Full-grain leather backpacks, travel organizers, and everyday carry gear.',
    displayOrder: 5,
    image: {
      url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
      publicId: '',
    },
  },
];

const buildProductsData = (catMap) => [
  {
    name: 'SoundCore Pulse Portable Bluetooth Speaker',
    sku: 'AUD-SDC-PLS1',
    brand: 'SoundCore',
    category: catMap['Audio & Wearables'],
    description:
      'IP67 waterproof portable speaker delivering 360-degree deep bass, 24-hour battery life, and PartyCast wireless stereo pairing.',
    price: 4299,
    originalPrice: 5499,
    stock: 34,
    isFeatured: true,
    soldCount: 68,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80',
        alt: 'SoundCore Pulse Portable Bluetooth Speaker',
      },
      {
        url: 'https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=80',
        alt: 'SoundCore Pulse Speaker Side View',
      },
    ],
    specifications: [
      { key: 'Battery Life', value: '24 Hours' },
      { key: 'Water Resistance', value: 'IP67 Dust & Waterproof' },
      { key: 'Connectivity', value: 'Bluetooth 5.3, USB-C' },
      { key: 'Output Power', value: '30W RMS Stereo' },
    ],
  },
  {
    name: 'Nordic Craft Full-Grain Leather Backpack',
    sku: 'BAG-NRC-BPK1',
    brand: 'Nordic Craft',
    category: catMap['Bags & Accessories'],
    description:
      'Weather-sealed minimalist commuter backpack with padded 16-inch laptop sleeve, hidden passport pocket, and breathable back panel.',
    price: 7999,
    originalPrice: 9999,
    stock: 22,
    isFeatured: true,
    soldCount: 47,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
        alt: 'Nordic Craft Backpack',
      },
    ],
    specifications: [
      { key: 'Capacity', value: '22 Liters' },
      { key: 'Laptop Fit', value: 'Up to 16 inches' },
      { key: 'Material', value: 'Ballistic Nylon & Full-Grain Trim' },
      { key: 'Weight', value: '950g' },
    ],
  },
  {
    name: 'AeroStride Cloud Runner Sneakers',
    sku: 'FSH-AER-RUN2',
    brand: 'AeroStride',
    category: catMap['Fashion & Footwear'],
    description:
      'Built for all-day urban walking and tempo runs, featuring seamless engineered mesh, anatomical heel lock, and high-abrasion carbon rubber outsole.',
    price: 5499,
    originalPrice: 6999,
    stock: 45,
    isFeatured: true,
    soldCount: 92,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
        alt: 'AeroStride Cloud Runner Sneakers',
      },
      {
        url: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=80',
        alt: 'AeroStride Cloud Runner Profile',
      },
    ],
    specifications: [
      { key: 'Upper', value: 'Seamless Engineered Knit Mesh' },
      { key: 'Midsole', value: 'Dual-Density Nitrogen Foam' },
      { key: 'Drop', value: '8mm Heel-to-Toe' },
      { key: 'Weight', value: '245g (UK 9)' },
    ],
  },
  {
    name: 'Keychron Q1 Pro Mechanical Keyboard',
    sku: 'HOM-KEY-Q1P1',
    brand: 'Keychron',
    category: catMap['Home & Workspace'],
    description:
      'CNC-machined aluminum wireless mechanical keyboard with hot-swappable tactile switches, double-gasket mount, and QMK/VIA programmability.',
    price: 16499,
    originalPrice: 19999,
    stock: 18,
    isFeatured: true,
    soldCount: 53,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
        alt: 'Keychron Q1 Pro Mechanical Keyboard',
      },
    ],
    specifications: [
      { key: 'Layout', value: '75% Compact ANSI' },
      { key: 'Connectivity', value: 'Bluetooth 5.1 & USB-C Wired' },
      { key: 'Chassis', value: '6063 CNC Aluminum' },
      { key: 'Compatibility', value: 'macOS, Windows, Linux' },
    ],
  },
  {
    name: 'ErgoMesh Pro High-Back Office Chair',
    sku: 'HOM-ERG-CHR1',
    brand: 'ErgoLab',
    category: catMap['Home & Workspace'],
    description:
      'Adaptive lumbar support ergonomic chair with breathable woven upholstery, 4D adjustable armrests, and synchronized tilt lock for 10-hour comfort.',
    price: 21990,
    originalPrice: 27990,
    stock: 14,
    isFeatured: false,
    soldCount: 31,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=900&q=80',
        alt: 'ErgoMesh Pro Office Chair',
      },
    ],
    specifications: [
      { key: 'Weight Capacity', value: '135 kg' },
      { key: 'Recline Angle', value: '90° to 135° Lockable' },
      { key: 'Warranty', value: '5 Years Frame & Hydraulics' },
    ],
  },
  {
    name: 'ProTab 11 OLED Creative Tablet (256GB)',
    sku: 'ELC-NXT-TAB1',
    brand: 'NexTech',
    category: catMap['Electronics'],
    description:
      'Ultra-thin 11-inch 120Hz Tandem OLED creative tablet with magnetic stylus support, desktop-grade chip, and studio quad speakers.',
    price: 54990,
    originalPrice: 59990,
    stock: 11,
    isFeatured: true,
    soldCount: 29,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=80',
        alt: 'ProTab 11 OLED Creative Tablet',
      },
    ],
    specifications: [
      { key: 'Display', value: '11" 120Hz OLED (2560x1600)' },
      { key: 'Storage', value: '256GB NVMe' },
      { key: 'Battery', value: 'Up to 12 Hours Video Playback' },
    ],
  },
  {
    name: 'Chronos Ultra Titanium Smartwatch',
    sku: 'AUD-CHR-WTC1',
    brand: 'Chronos',
    category: catMap['Audio & Wearables'],
    description:
      'Aerospace-grade titanium smartwatch with sapphire crystal lens, dual-frequency GPS, ECG heart monitoring, and 10-day battery endurance.',
    price: 18499,
    originalPrice: 22999,
    stock: 19,
    isFeatured: true,
    soldCount: 64,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
        alt: 'Chronos Ultra Titanium Smartwatch',
      },
    ],
    specifications: [
      { key: 'Case Material', value: 'Grade 5 Titanium' },
      { key: 'Water Rating', value: '100m / 10 ATM' },
      { key: 'Battery Life', value: '10 Days Typical Use' },
    ],
  },
  {
    name: 'OpticWay Polarized Classic Sunglasses',
    sku: 'FSH-OPT-SUN1',
    brand: 'OpticWay',
    category: catMap['Fashion & Footwear'],
    description:
      'Hand-finished acetate frame paired with UV400 anti-reflective polarized lenses for crisp outdoor visibility and zero glare.',
    price: 2999,
    originalPrice: 3999,
    stock: 40,
    isFeatured: false,
    soldCount: 55,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80',
        alt: 'OpticWay Polarized Classic Sunglasses',
      },
    ],
    specifications: [
      { key: 'UV Protection', value: '100% UV400 Polarized' },
      { key: 'Frame', value: 'Italian Bio-Acetate' },
    ],
  },
  {
    name: 'Lumina Arc Matte Desk Lamp',
    sku: 'HOM-LUM-LMP1',
    brand: 'Lumina',
    category: catMap['Home & Workspace'],
    description:
      'Articulated matte charcoal aluminum desk lamp with stepless dimming, 95+ CRI eye-care LED array, and touch color-temperature control.',
    price: 3499,
    originalPrice: 4499,
    stock: 4,
    lowStockThreshold: 5,
    isFeatured: false,
    soldCount: 38,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
        alt: 'Lumina Arc Matte Desk Lamp',
      },
    ],
    specifications: [
      { key: 'Color Temp', value: '2700K - 6000K' },
      { key: 'CRI', value: '95+ Ra Flicker-Free' },
    ],
  },
  {
    name: 'Alpha Mirrorless 4K Creator Camera Kit',
    sku: 'ELC-ALP-CAM1',
    brand: 'ApexCam',
    category: catMap['Electronics'],
    description:
      '26MP APS-C mirrorless camera with 4K 60fps 10-bit recording, real-time eye autofocus, and 16-50mm power zoom lens.',
    price: 78990,
    originalPrice: 87990,
    stock: 3,
    lowStockThreshold: 5,
    isFeatured: true,
    soldCount: 19,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
        alt: 'Alpha Mirrorless 4K Creator Camera Kit',
      },
    ],
    specifications: [
      { key: 'Sensor', value: '26.1MP Exmor R CMOS' },
      { key: 'Video', value: '4K 60p 10-bit 4:2:2' },
    ],
  },
  {
    name: 'StudioANC Pro Wireless Headphones',
    sku: 'AUD-STD-HDP1',
    brand: 'SoundCore',
    category: catMap['Audio & Wearables'],
    description:
      'Hybrid active noise-cancelling over-ear headphones with 40mm beryllium drivers, LDAC Hi-Res audio, and plush memory foam cushions.',
    price: 11999,
    originalPrice: 14999,
    stock: 27,
    isFeatured: false,
    soldCount: 74,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
        alt: 'StudioANC Pro Wireless Headphones',
      },
    ],
    specifications: [
      { key: 'ANC Depth', value: 'Up to 45dB Hybrid' },
      { key: 'Playtime', value: '45 Hours (ANC On)' },
    ],
  },
  {
    name: 'UltraSharp 27" 4K USB-C Hub Monitor',
    sku: 'ELC-NXT-MON1',
    brand: 'NexTech',
    category: catMap['Electronics'],
    description:
      'Factory-calibrated 4K IPS Black panel with 98% DCI-P3 color accuracy, 90W USB-C power delivery, and height-adjustable stand.',
    price: 38990,
    originalPrice: 44990,
    stock: 9,
    isFeatured: false,
    soldCount: 24,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
        alt: 'UltraSharp 27 4K Monitor',
      },
    ],
    specifications: [
      { key: 'Resolution', value: '3840 x 2160 (4K UHD)' },
      { key: 'Power Delivery', value: '90W USB-C Single Cable' },
    ],
  },
  {
    name: 'Vanguard Everyday Tech Organizer Sling',
    sku: 'BAG-VNG-SLG1',
    brand: 'Nordic Craft',
    category: catMap['Bags & Accessories'],
    description:
      'Compact crossbody sling with RFID-shielded pockets, accordion cable compartments, and magnetic quick-release buckle.',
    price: 3299,
    originalPrice: 3999,
    stock: 31,
    isFeatured: false,
    soldCount: 42,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
        alt: 'Vanguard Tech Organizer Sling',
      },
    ],
    specifications: [
      { key: 'Volume', value: '4.5 Liters' },
      { key: 'Zippers', value: 'YKK AquaGuard' },
    ],
  },
  {
    name: 'Merino Knit Minimalist Crewneck',
    sku: 'FSH-MRN-SWT1',
    brand: 'AeroStride',
    category: catMap['Fashion & Footwear'],
    description:
      'Temperature-regulating superfine Australian merino wool sweater tailored for clean layering across work and travel.',
    price: 4499,
    originalPrice: 5999,
    stock: 25,
    isFeatured: false,
    soldCount: 33,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80',
        alt: 'Merino Knit Minimalist Crewneck',
      },
    ],
    specifications: [
      { key: 'Fabric', value: '100% Extra-Fine Merino Wool' },
      { key: 'Care', value: 'Cold Gentle Machine Wash' },
    ],
  },
  {
    name: 'Walnut Monitor Stand & Desk Shelf',
    sku: 'HOM-WAL-SHF1',
    brand: 'ErgoLab',
    category: catMap['Home & Workspace'],
    description:
      'Solid American walnut desk riser elevating dual monitors to ergonomic eye level while hiding keyboards and docks underneath.',
    price: 6499,
    originalPrice: 7999,
    stock: 4,
    lowStockThreshold: 5,
    isFeatured: false,
    soldCount: 27,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=900&q=80',
        alt: 'Walnut Monitor Stand',
      },
    ],
    specifications: [
      { key: 'Dimensions', value: '112 x 23 x 11 cm' },
      { key: 'Finish', value: 'Hand-rubbed Matte Walnut' },
    ],
  },
  {
    name: 'SonicAir True Wireless Studio Earbuds',
    sku: 'AUD-SNC-EAR1',
    brand: 'Chronos',
    category: catMap['Audio & Wearables'],
    description:
      'Featherweight ANC earbuds with adaptive transparency mode, spatial head-tracking audio, and wireless Qi charging case.',
    price: 6999,
    originalPrice: 8999,
    stock: 50,
    isFeatured: false,
    soldCount: 81,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
        alt: 'SonicAir True Wireless Earbuds',
      },
    ],
    specifications: [
      { key: 'Battery', value: '8h Buds + 28h Case' },
      { key: 'Charging', value: 'USB-C & Qi Wireless' },
    ],
  },
];

const seedDatabase = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is required to run the seed script.');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding...');

  // 1. Seed Admin User from environment variables
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@nexcart.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@NexCart2026!';

  let admin = await User.findOne({ email: adminEmail }).select('+password');
  if (!admin) {
    admin = await User.create({
      name: 'Arjun Mehta (Admin)',
      email: adminEmail,
      password: adminPassword,
      phone: '+91 98765 00001',
      role: 'admin',
      isActive: true,
    });
    console.log(`Created admin user: ${adminEmail}`);
  } else {
    let updated = false;
    if (admin.role !== 'admin') {
      admin.role = 'admin';
      updated = true;
    }
    if (!admin.isActive) {
      admin.isActive = true;
      updated = true;
    }
    if (process.env.ADMIN_PASSWORD && !(await admin.comparePassword(adminPassword))) {
      admin.password = adminPassword;
      updated = true;
    }
    if (updated) {
      await admin.save();
      console.log(`Updated admin credentials/role for: ${adminEmail}`);
    } else {
      console.log(`Admin user already exists: ${adminEmail}`);
    }
  }

  // Optional demo customer for realistic initial dashboard / reviews if none exist
  const demoCustomerEmail = 'customer@nexcart.com';
  let demoCustomer = await User.findOne({ email: demoCustomerEmail });
  if (!demoCustomer) {
    demoCustomer = await User.create({
      name: 'Ravi Kiran',
      email: demoCustomerEmail,
      password: 'Customer@123',
      phone: '+91 98765 43210',
      role: 'customer',
      isActive: true,
    });
    await Address.create({
      user: demoCustomer._id,
      label: 'Home',
      fullName: 'Ravi Kiran',
      phone: '+91 98765 43210',
      street: '42 Indiranagar 100ft Road',
      apartment: 'Apt 3B',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
      isDefault: true,
    });
    console.log(`Created demo customer: ${demoCustomerEmail}`);
  }

  // 2. Seed Categories idempotently
  const catMap = {};
  for (const cat of categoriesData) {
    const slug = slugify(cat.name);
    let existingCat = await Category.findOne({ slug });
    if (!existingCat) {
      existingCat = await Category.create({ ...cat, slug });
      console.log(`Created category: ${cat.name}`);
    }
    catMap[cat.name] = existingCat._id;
  }

  // 3. Seed Products idempotently by SKU
  const productsPayload = buildProductsData(catMap);
  const seededProducts = [];
  for (const prod of productsPayload) {
    let existingProd = await Product.findOne({ sku: prod.sku });
    if (!existingProd) {
      existingProd = await Product.create({
        ...prod,
        slug: slugify(prod.name),
      });
      console.log(`Created product: ${prod.name}`);
    }
    seededProducts.push(existingProd);
  }

  // 4. Seed Coupons idempotently
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  const couponsData = [
    {
      code: 'WELCOME10',
      description: '10% off on orders above ₹1,999 (up to ₹2,000)',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 1999,
      maxDiscountAmount: 2000,
      expiryDate: nextYear,
      usageLimit: 500,
      isActive: true,
    },
    {
      code: 'NEXCART500',
      description: 'Flat ₹500 off on orders above ₹4,999',
      discountType: 'fixed',
      discountValue: 500,
      minOrderAmount: 4999,
      maxDiscountAmount: null,
      expiryDate: nextYear,
      usageLimit: 250,
      isActive: true,
    },
  ];

  for (const c of couponsData) {
    const exists = await Coupon.findOne({ code: c.code });
    if (!exists) {
      await Coupon.create(c);
      console.log(`Created coupon: ${c.code}`);
    }
  }

  // 5. Seed initial sample orders & reviews only if Orders collection is empty
  const existingOrdersCount = await Order.countDocuments();
  if (existingOrdersCount === 0 && seededProducts.length >= 6) {
    const now = new Date();
    const monthsAgo = (m) => {
      const d = new Date(now);
      d.setMonth(d.getMonth() - m);
      return d;
    };

    const sampleOrders = [
      {
        orderNumber: 'ORD-20261201-104210',
        user: demoCustomer._id,
        items: [
          {
            product: seededProducts[5]._id, // ProTab
            name: seededProducts[5].name,
            sku: seededProducts[5].sku,
            image: seededProducts[5].images[0]?.url || '',
            price: seededProducts[5].price,
            quantity: 1,
            itemTotal: seededProducts[5].price,
          },
        ],
        shippingAddress: {
          fullName: 'Ravi Kiran',
          phone: '+91 98765 43210',
          street: '42 Indiranagar 100ft Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
        },
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        orderStatus: 'Delivered',
        subtotal: 54990,
        taxAmount: Math.round(54990 * 0.18),
        shippingCost: 0,
        discountAmount: 0,
        totalAmount: 54990 + Math.round(54990 * 0.18),
        createdAt: monthsAgo(2),
        updatedAt: monthsAgo(2),
      },
      {
        orderNumber: 'ORD-20261205-208411',
        user: demoCustomer._id,
        items: [
          {
            product: seededProducts[2]._id, // AeroStride
            name: seededProducts[2].name,
            sku: seededProducts[2].sku,
            image: seededProducts[2].images[0]?.url || '',
            price: seededProducts[2].price,
            quantity: 1,
            itemTotal: seededProducts[2].price,
          },
          {
            product: seededProducts[6]._id, // Chronos
            name: seededProducts[6].name,
            sku: seededProducts[6].sku,
            image: seededProducts[6].images[0]?.url || '',
            price: seededProducts[6].price,
            quantity: 1,
            itemTotal: seededProducts[6].price,
          },
        ],
        shippingAddress: {
          fullName: 'Ravi Kiran',
          phone: '+91 98765 43210',
          street: '42 Indiranagar 100ft Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
        },
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        orderStatus: 'Confirmed',
        subtotal: 23998,
        taxAmount: 4320,
        shippingCost: 0,
        discountAmount: 0,
        totalAmount: 28318,
        createdAt: monthsAgo(0),
        updatedAt: monthsAgo(0),
      },
      {
        orderNumber: 'ORD-20261118-551902',
        user: demoCustomer._id,
        items: [
          {
            product: seededProducts[4]._id, // ErgoMesh Chair
            name: seededProducts[4].name,
            sku: seededProducts[4].sku,
            image: seededProducts[4].images[0]?.url || '',
            price: seededProducts[4].price,
            quantity: 1,
            itemTotal: seededProducts[4].price,
          },
        ],
        shippingAddress: {
          fullName: 'Ravi Kiran',
          phone: '+91 98765 43210',
          street: '42 Indiranagar 100ft Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
        },
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        orderStatus: 'Processing',
        subtotal: 21990,
        taxAmount: Math.round(21990 * 0.18),
        shippingCost: 0,
        discountAmount: 0,
        totalAmount: 21990 + Math.round(21990 * 0.18),
        createdAt: monthsAgo(1),
        updatedAt: monthsAgo(1),
      },
    ];

    for (const o of sampleOrders) {
      const created = await Order.create({
        ...o,
        statusHistory: [{ status: o.orderStatus, timestamp: o.createdAt, note: 'Seeded demo order' }],
      });
      await Payment.create({
        order: created._id,
        user: created.user,
        gateway: created.paymentMethod,
        amount: created.totalAmount,
        status: created.paymentStatus === 'paid' ? 'captured' : 'created',
      });
    }

    // Seed verified reviews for top products so stars and review counts look authentic
    const sampleReviews = [
      {
        user: demoCustomer._id,
        product: seededProducts[2]._id,
        rating: 5,
        title: 'Best daily runner I have owned',
        comment: 'Super light, breathable mesh, and great grip even on wet pavement.',
        isVerifiedPurchase: true,
      },
      {
        user: demoCustomer._id,
        product: seededProducts[5]._id,
        rating: 5,
        title: 'OLED display is razor sharp',
        comment: 'Handles illustration and 4K timeline scrubbing effortlessly.',
        isVerifiedPurchase: true,
      },
      {
        user: demoCustomer._id,
        product: seededProducts[0]._id,
        rating: 4,
        title: 'Punchy bass in a compact shell',
        comment: 'Battery easily lasts an entire weekend trip.',
        isVerifiedPurchase: true,
      },
      {
        user: demoCustomer._id,
        product: seededProducts[4]._id,
        rating: 5,
        title: 'Saved my lower back',
        comment: 'Build quality feels rock solid and the lumbar support is awesome.',
        isVerifiedPurchase: true,
      },
    ];

    for (const r of sampleReviews) {
      await Review.create(r);
    }
    console.log('Seeded initial orders and verified reviews.');
  }

  console.log('NexCart database seeding complete!');
  await mongoose.disconnect();
};

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
