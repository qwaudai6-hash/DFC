import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  console.log("Seeding DFC Pakistan Multi-Branch database...");

  // 1. Branches (Nationwide scalable network starting with Depalpur, Okara, Sahiwal)
  const branch1 = await prisma.branch.upsert({
    where: { code: "BR-01" },
    update: {},
    create: {
      code: "BR-01",
      name: "DFC Depalpur — Branch 1 (Flagship)",
      slug: "dfc-depalpur-branch-1",
      city: "Depalpur",
      address: "Delhi Mall, Near Pakpattan Chowk, Okara Road, Depalpur",
      plusCode: "MJFX+FGF",
      latitude: 30.6736831,
      longitude: 73.6487707,
      deliveryRadiusKm: 12,
      phonePrimary: "0310-3377882",
      phoneSecondary: "0326-2277882",
      landline: "+92 44 4540682",
      whatsappNumber: "923103377882",
      openingTime: "10:00 AM",
      closingTime: "01:00 AM",
      isOpen: true,
      isActive: true,
      deliveryTimeMins: 30,
      minOrderAmount: 350,
      defaultDeliveryFee: 80,
      sortOrder: 1,
    },
  });

  const branch2 = await prisma.branch.upsert({
    where: { code: "BR-02" },
    update: {},
    create: {
      code: "BR-02",
      name: "DFC Okara — Branch 2 (M.A. Jinnah Rd)",
      slug: "dfc-okara-branch-2",
      city: "Okara",
      address: "M.A. Jinnah Road, Near Main Commercial Market, Okara",
      plusCode: "RCRW+68",
      latitude: 30.8081,
      longitude: 73.4458,
      deliveryRadiusKm: 14,
      phonePrimary: "0323-4477882",
      phoneSecondary: "0323-4233332",
      landline: "+92 44 2521082",
      whatsappNumber: "923234477882",
      openingTime: "10:00 AM",
      closingTime: "01:00 AM",
      isOpen: true,
      isActive: true,
      deliveryTimeMins: 35,
      minOrderAmount: 400,
      defaultDeliveryFee: 100,
      sortOrder: 2,
    },
  });

  const branch3 = await prisma.branch.upsert({
    where: { code: "BR-03" },
    update: {},
    create: {
      code: "BR-03",
      name: "DFC Sahiwal — Branch 3 (High Street)",
      slug: "dfc-sahiwal-branch-3",
      city: "Sahiwal",
      address: "High Street, Near Farid Town & Mission Chowk, Sahiwal",
      plusCode: "M496+7H",
      latitude: 30.6682,
      longitude: 73.1114,
      deliveryRadiusKm: 15,
      phonePrimary: "0326-2277882",
      phoneSecondary: "0310-3377882",
      landline: "+92 40 4220982",
      whatsappNumber: "923262277882",
      openingTime: "11:00 AM",
      closingTime: "02:00 AM",
      isOpen: true,
      isActive: true,
      deliveryTimeMins: 35,
      minOrderAmount: 400,
      defaultDeliveryFee: 100,
      sortOrder: 3,
    },
  });

  // 2. Admin Users (Super Admin + Strictly Branch-Scoped Managers)
  await prisma.adminUser.upsert({
    where: { email: "admin@dfcdepalpur.pk" },
    update: { role: "SUPER_ADMIN", branchId: null },
    create: {
      email: "admin@dfcdepalpur.pk",
      name: "DFC Super Admin",
      role: "SUPER_ADMIN",
      branchId: null,
      passwordHash: hashPassword("DFC@2026"),
    },
  });

  await prisma.adminUser.upsert({
    where: { email: "branch1@dfcdepalpur.pk" },
    update: { role: "BRANCH_MANAGER", branchId: branch1.id },
    create: {
      email: "branch1@dfcdepalpur.pk",
      name: "Depalpur Branch 1 Manager",
      role: "BRANCH_MANAGER",
      branchId: branch1.id,
      passwordHash: hashPassword("Branch1@2026"),
    },
  });

  await prisma.adminUser.upsert({
    where: { email: "branch2@dfcdepalpur.pk" },
    update: { role: "BRANCH_MANAGER", branchId: branch2.id },
    create: {
      email: "branch2@dfcdepalpur.pk",
      name: "Okara Branch 2 Manager",
      role: "BRANCH_MANAGER",
      branchId: branch2.id,
      passwordHash: hashPassword("Branch2@2026"),
    },
  });

  await prisma.adminUser.upsert({
    where: { email: "branch3@dfcdepalpur.pk" },
    update: { role: "BRANCH_MANAGER", branchId: branch3.id },
    create: {
      email: "branch3@dfcdepalpur.pk",
      name: "Sahiwal Branch 3 Manager",
      role: "BRANCH_MANAGER",
      branchId: branch3.id,
      passwordHash: hashPassword("Branch3@2026"),
    },
  });

  // 3. Branch-Scoped Riders Roster
  const riderCount = await prisma.rider.count();
  let depalpurRider1Id: string | null = null;
  let depalpurRider2Id: string | null = null;
  let okaraRider1Id: string | null = null;

  if (riderCount === 0) {
    const defaultRiderPass = hashPassword("Rider@123");
    const r1 = await prisma.rider.create({
      data: {
        branchId: branch1.id,
        name: "Ali Raza",
        phone: "0312-6654321",
        vehicleNumber: "OKR-4412",
        passwordHash: defaultRiderPass,
        status: "AVAILABLE",
      },
    });
    const r2 = await prisma.rider.create({
      data: {
        branchId: branch1.id,
        name: "Bilal Ahmed",
        phone: "0301-8899001",
        vehicleNumber: "OKR-7782",
        passwordHash: defaultRiderPass,
        status: "ON_DELIVERY",
      },
    });
    await prisma.rider.createMany({
      data: [
        {
          branchId: branch1.id,
          name: "Kashif Mahmood",
          phone: "0314-4411223",
          vehicleNumber: "OKR-9921",
          passwordHash: defaultRiderPass,
          status: "AVAILABLE",
        },
        {
          branchId: branch1.id,
          name: "Sajid Iqbal",
          phone: "0306-3312890",
          vehicleNumber: "OKR-2104",
          passwordHash: defaultRiderPass,
          status: "AVAILABLE",
        },
      ],
    });

    const or1 = await prisma.rider.create({
      data: {
        branchId: branch2.id,
        name: "Salman Tariq",
        phone: "0321-5543210",
        vehicleNumber: "OKR-6510",
        passwordHash: defaultRiderPass,
        status: "AVAILABLE",
      },
    });
    await prisma.rider.createMany({
      data: [
        {
          branchId: branch2.id,
          name: "Zeeshan Malik",
          phone: "0300-7712345",
          vehicleNumber: "OKR-3309",
          passwordHash: defaultRiderPass,
          status: "AVAILABLE",
        },
        {
          branchId: branch3.id,
          name: "Waqas Ali",
          phone: "0333-6612398",
          vehicleNumber: "SLR-8820",
          passwordHash: defaultRiderPass,
          status: "AVAILABLE",
        },
        {
          branchId: branch3.id,
          name: "Noman Shah",
          phone: "0315-9944120",
          vehicleNumber: "SLR-1940",
          passwordHash: defaultRiderPass,
          status: "AVAILABLE",
        },
      ],
    });
    depalpurRider1Id = r1.id;
    depalpurRider2Id = r2.id;
    okaraRider1Id = or1.id;
  }

  // 4. Global Brand Settings
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "DFC Pakistan",
      tagline: "Delhi Fried Chicken · Artisan Pizza & Fast Food",
      address: "Delhi Mall, Near Pakpattan Chowk, Okara Road, Depalpur",
      plusCode: "MJFX+FGF",
      phonePrimary: "0310-3377882",
      phoneSecondary: "0326-2277882",
      landline: "+92 44 4540682",
      whatsappNumber: "923103377882",
      socialHandle: "@DFCdepalpur",
      openingTime: "10:00 AM",
      closingTime: "01:00 AM",
      isOpen: true,
      deliveryTimeMins: 35,
      minOrderAmount: 350,
      defaultDeliveryFee: 100,
      taxPercent: 0,
      announcementText:
        "Free delivery above Rs. 2,000 · Auto-routed to your nearest DFC Branch (Depalpur, Okara & Sahiwal)",
    },
  });

  // 5. Branch-Specific Delivery Areas
  const areasByBranch = [
    // Branch 1: Depalpur
    { branchId: branch1.id, name: "Pakpattan Chowk & Delhi Mall", deliveryFee: 60, estimatedMins: 20, sortOrder: 1 },
    { branchId: branch1.id, name: "Okara Road & Kachehry Chowk", deliveryFee: 80, estimatedMins: 25, sortOrder: 2 },
    { branchId: branch1.id, name: "Kasur Road & Main Bazar", deliveryFee: 100, estimatedMins: 30, sortOrder: 3 },
    { branchId: branch1.id, name: "Baseerpur Road & Civil Hospital", deliveryFee: 100, estimatedMins: 30, sortOrder: 4 },
    { branchId: branch1.id, name: "Model Town & Housing Colony", deliveryFee: 100, estimatedMins: 30, sortOrder: 5 },
    { branchId: branch1.id, name: "Depalpur Bypass & Ghalla Mandi", deliveryFee: 130, estimatedMins: 35, sortOrder: 6 },
    { branchId: branch1.id, name: "Haveli Lakha Road", deliveryFee: 150, estimatedMins: 40, sortOrder: 7 },
    { branchId: branch1.id, name: "Wasawewala Road & Outskirts", deliveryFee: 180, estimatedMins: 45, sortOrder: 8 },
    // Branch 2: Okara
    { branchId: branch2.id, name: "M.A. Jinnah Road & Main Market", deliveryFee: 80, estimatedMins: 25, sortOrder: 1 },
    { branchId: branch2.id, name: "Faisalabad Road & Shell Pump", deliveryFee: 90, estimatedMins: 25, sortOrder: 2 },
    { branchId: branch2.id, name: "Benazir Road & Commercial Area", deliveryFee: 100, estimatedMins: 30, sortOrder: 3 },
    { branchId: branch2.id, name: "G.T. Road & General Bus Stand", deliveryFee: 100, estimatedMins: 30, sortOrder: 4 },
    { branchId: branch2.id, name: "Shadman Colony & Govt Colony", deliveryFee: 120, estimatedMins: 35, sortOrder: 5 },
    { branchId: branch2.id, name: "Okara Cantt & Bypass", deliveryFee: 150, estimatedMins: 40, sortOrder: 6 },
    // Branch 3: Sahiwal
    { branchId: branch3.id, name: "High Street & Mission Chowk", deliveryFee: 80, estimatedMins: 25, sortOrder: 1 },
    { branchId: branch3.id, name: "Farid Town & Stadium Road", deliveryFee: 100, estimatedMins: 30, sortOrder: 2 },
    { branchId: branch3.id, name: "Shadman Town Sahiwal", deliveryFee: 110, estimatedMins: 30, sortOrder: 3 },
    { branchId: branch3.id, name: "Model Town & Girls College Rd", deliveryFee: 110, estimatedMins: 35, sortOrder: 4 },
    { branchId: branch3.id, name: "G.T. Road & Canal Colony", deliveryFee: 140, estimatedMins: 40, sortOrder: 5 },
  ];

  for (const area of areasByBranch) {
    await prisma.deliveryArea.upsert({
      where: { branchId_name: { branchId: area.branchId, name: area.name } },
      update: area,
      create: area,
    });
  }

  // 6. Hero Banners
  await prisma.banner.deleteMany();
  await prisma.banner.createMany({
    data: [
      {
        title: "Crown Crust. Perfected.",
        subtitle:
          "Cheese-stuffed golden crown edges, flame-grilled Chicken Tikka, and freshly pulled mozzarella — baked hot at your nearest DFC branch.",
        badge: "Signature Craft",
        ctaText: "Explore Crown Crust",
        ctaCategorySlug: "crown-crust",
        imageUrl: "/images/hero-crown-crust.jpg",
        sortOrder: 1,
      },
      {
        title: "Crispy Zinger Combos from Rs. 540",
        subtitle:
          "Hand-breaded flaky crunch, melted cheddar, seasoned fries, and chilled drinks delivered piping hot to your GPS pin.",
        badge: "Most Ordered",
        ctaText: "Shop Hot Deals",
        ctaCategorySlug: "hot-deals",
        imageUrl: "/images/hero-zinger-combo.jpg",
        sortOrder: 2,
      },
      {
        title: "Family Feasts Made for Sharing",
        subtitle:
          "Curated multi-pizza, hot wings, and Zinger boxes starting at Rs. 1,390. Use code FAMILY250 for Rs. 250 off.",
        badge: "Save Rs. 250",
        ctaText: "View Family Deals",
        ctaCategorySlug: "hot-deals",
        imageUrl: "/images/deal-family-feast.jpg",
        sortOrder: 3,
      },
    ],
  });

  // 7. Addon Groups & Options
  const addonGroupDefs = [
    {
      slug: "pizza-crust",
      name: "Choose Your Crust",
      description: "Select your freshly baked dough style",
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 1,
      options: [
        { name: "Pan / Hand Tossed", priceDelta: 0, isDefault: true, sortOrder: 1 },
        { name: "Thin & Crispy", priceDelta: 0, isDefault: false, sortOrder: 2 },
        { name: "Crown Crust (Cheese Stuffed)", priceDelta: 250, isDefault: false, sortOrder: 3 },
        { name: "Kabab Stuffer Crust", priceDelta: 300, isDefault: false, sortOrder: 4 },
      ],
    },
    {
      slug: "deal-pizza-flavor",
      name: "Choose Pizza Flavor",
      description: "Pick your preferred signature pizza flavor",
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 2,
      options: [
        { name: "Chicken Tikka B.B.Q.", priceDelta: 0, isDefault: true, sortOrder: 1 },
        { name: "Chicken Fajita", priceDelta: 0, isDefault: false, sortOrder: 2 },
        { name: "Hot & Spicy", priceDelta: 0, isDefault: false, sortOrder: 3 },
        { name: "Chicken Supreme", priceDelta: 0, isDefault: false, sortOrder: 4 },
        { name: "Chicken Extreme Special (3-Flavor)", priceDelta: 80, isDefault: false, sortOrder: 5 },
        { name: "Malai Boti Special", priceDelta: 80, isDefault: false, sortOrder: 6 },
        { name: "Cheese Lover", priceDelta: 0, isDefault: false, sortOrder: 7 },
      ],
    },
    {
      slug: "deal-pizza-flavor-2",
      name: "Choose 2nd Pizza Flavor",
      description: "Pick the flavor for your second pizza",
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 3,
      options: [
        { name: "Chicken Fajita", priceDelta: 0, isDefault: true, sortOrder: 1 },
        { name: "Chicken Tikka B.B.Q.", priceDelta: 0, isDefault: false, sortOrder: 2 },
        { name: "Hot & Spicy", priceDelta: 0, isDefault: false, sortOrder: 3 },
        { name: "Chicken Supreme", priceDelta: 0, isDefault: false, sortOrder: 4 },
        { name: "Chicken Extreme Special", priceDelta: 80, isDefault: false, sortOrder: 5 },
        { name: "Malai Boti Special", priceDelta: 80, isDefault: false, sortOrder: 6 },
      ],
    },
    {
      slug: "deal-drink",
      name: "Choose Cold Drink",
      description: "Select your chilled beverage",
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 4,
      options: [
        { name: "Pepsi", priceDelta: 0, isDefault: true, sortOrder: 1 },
        { name: "7Up", priceDelta: 0, isDefault: false, sortOrder: 2 },
        { name: "Mirinda", priceDelta: 0, isDefault: false, sortOrder: 3 },
        { name: "Mountain Dew", priceDelta: 0, isDefault: false, sortOrder: 4 },
        { name: "Sting Berry", priceDelta: 40, isDefault: false, sortOrder: 5 },
      ],
    },
    {
      slug: "pizza-toppings",
      name: "Extra Toppings",
      description: "Customize with extra cheese, chicken, or veggies",
      isRequired: false,
      minSelect: 0,
      maxSelect: 4,
      sortOrder: 5,
      options: [
        { name: "Extra Mozzarella Cheese", priceDelta: 180, isDefault: false, sortOrder: 1 },
        { name: "Extra BBQ Chicken Chunks", priceDelta: 200, isDefault: false, sortOrder: 2 },
        { name: "Black Olives", priceDelta: 80, isDefault: false, sortOrder: 3 },
        { name: "Jalapeños", priceDelta: 70, isDefault: false, sortOrder: 4 },
        { name: "Mushrooms", priceDelta: 120, isDefault: false, sortOrder: 5 },
        { name: "Sweet Corn", priceDelta: 80, isDefault: false, sortOrder: 6 },
      ],
    },
    {
      slug: "dip-sauces",
      name: "Signature Dipping Sauces",
      description: "Freshly crafted house dips",
      isRequired: false,
      minSelect: 0,
      maxSelect: 4,
      sortOrder: 6,
      options: [
        { name: "DFC Garlic Mayo Dip", priceDelta: 70, isDefault: false, sortOrder: 1 },
        { name: "Smoky BBQ Dip", priceDelta: 70, isDefault: false, sortOrder: 2 },
        { name: "Chipotle Spicy Dip", priceDelta: 80, isDefault: false, sortOrder: 3 },
        { name: "Jalapeño Ranch Dip", priceDelta: 90, isDefault: false, sortOrder: 4 },
      ],
    },
    {
      slug: "burger-addons",
      name: "Upgrade Your Burger",
      description: "Add extra crunch, cheese, or fries",
      isRequired: false,
      minSelect: 0,
      maxSelect: 3,
      sortOrder: 7,
      options: [
        { name: "Extra Cheddar Cheese Slice", priceDelta: 80, isDefault: false, sortOrder: 1 },
        { name: "Add Regular Masala Fries", priceDelta: 180, isDefault: false, sortOrder: 2 },
        { name: "Add Regular Soft Drink", priceDelta: 120, isDefault: false, sortOrder: 3 },
        { name: "Extra Garlic Mayo Dip", priceDelta: 70, isDefault: false, sortOrder: 4 },
      ],
    },
  ];

  const groupMap: Record<string, string> = {};
  for (const g of addonGroupDefs) {
    const existing = await prisma.addonGroup.findUnique({ where: { slug: g.slug } });
    if (existing) {
      await prisma.addonOption.deleteMany({ where: { groupId: existing.id } });
      const updated = await prisma.addonGroup.update({
        where: { id: existing.id },
        data: {
          name: g.name,
          description: g.description,
          isRequired: g.isRequired,
          minSelect: g.minSelect,
          maxSelect: g.maxSelect,
          sortOrder: g.sortOrder,
          options: { create: g.options },
        },
      });
      groupMap[g.slug] = updated.id;
    } else {
      const created = await prisma.addonGroup.create({
        data: {
          slug: g.slug,
          name: g.name,
          description: g.description,
          isRequired: g.isRequired,
          minSelect: g.minSelect,
          maxSelect: g.maxSelect,
          sortOrder: g.sortOrder,
          options: { create: g.options },
        },
      });
      groupMap[g.slug] = created.id;
    }
  }

  // 8. Categories
  const categoryDefs = [
    { slug: "hot-deals", name: "Hot Deals", description: "Signature DFC value boxes & family bundles", icon: "sparkles", imageUrl: "/images/deal-family-feast.jpg", sortOrder: 1 },
    { slug: "signature-pizzas", name: "Signature Pizzas", description: "Hand-stretched dough with rich sauces & 100% real mozzarella", icon: "pizza", imageUrl: "/images/pizza-tikka.jpg", sortOrder: 2 },
    { slug: "crown-crust", name: "Crown & Stuffed", description: "Cheese-filled crown pockets & seekh kabab stuffed crusts", icon: "crown", imageUrl: "/images/pizza-crown.jpg", sortOrder: 3 },
    { slug: "zinger-burgers", name: "Zinger & Burgers", description: "Golden hand-breaded crispy chicken & grill burgers", icon: "sandwich", imageUrl: "/images/burger-zinger.jpg", sortOrder: 4 },
    { slug: "fried-chicken-wings", name: "Fried Chicken & Wings", description: "Signature Delhi Fried Chicken pieces, hot & oven-baked wings", icon: "flame", imageUrl: "/images/fried-chicken-wings.jpg", sortOrder: 5 },
    { slug: "rolls-pasta", name: "Rolls, Pasta & Fries", description: "BBQ spin rolls, club sandwiches, creamy pasta & loaded fries", icon: "utensils", imageUrl: "/images/pasta-fries.jpg", sortOrder: 6 },
    { slug: "sides-beverages", name: "Sides & Drinks", description: "Garlic bread, seasoned fries & chilled soft drinks", icon: "cup", imageUrl: "/images/roll-sandwich.jpg", sortOrder: 7 },
  ];

  const catMap: Record<string, string> = {};
  for (const c of categoryDefs) {
    const cat = await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
    catMap[c.slug] = cat.id;
  }

  // 9. Products (32 complete menu items)
  type ProductSeed = {
    categorySlug: string;
    slug: string;
    name: string;
    description: string;
    imageUrl: string;
    basePrice: number;
    compareAtPrice?: number;
    isFeatured?: boolean;
    isPopular?: boolean;
    isDeal?: boolean;
    isSpicy?: boolean;
    badge?: string;
    sortOrder: number;
    variants?: { name: string; price: number; isDefault?: boolean; sortOrder: number }[];
    addonGroupSlugs?: string[];
  };

  const products: ProductSeed[] = [
    { categorySlug: "hot-deals", slug: "dfc-deal-1-zinger-combo", name: "DFC Deal 1 — Zinger Value Box", description: "1 Crispy Zinger Burger + Regular Masala Fries + Regular Chilled Drink.", imageUrl: "/images/burger-zinger.jpg", basePrice: 540, compareAtPrice: 630, isFeatured: true, isPopular: true, isDeal: true, badge: "Best Value", sortOrder: 1, addonGroupSlugs: ["deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-2-zinger-chicken-combo", name: "DFC Deal 2 — Zinger & Crunch Box", description: "1 Crispy Zinger Burger + 1 Crispy Chicken Piece + Regular Fries + Regular Drink.", imageUrl: "/images/fried-chicken-wings.jpg", basePrice: 650, compareAtPrice: 780, isPopular: true, isDeal: true, badge: "Save Rs. 130", sortOrder: 2, addonGroupSlugs: ["deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-3-wings-pizza-solo", name: "DFC Deal 3 — Wings & Small Pizza", description: "6 Oven-Baked Wings + 1 Small Signature Pizza (Your Flavor) + 500ml Drink.", imageUrl: "/images/pizza-tikka.jpg", basePrice: 740, compareAtPrice: 920, isFeatured: true, isPopular: true, isDeal: true, badge: "Hot Deal", sortOrder: 3, addonGroupSlugs: ["deal-pizza-flavor", "deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-4-rolls-sandwich-platter", name: "DFC Deal 4 — Rolls & BBQ Platter", description: "4 Pcs Chicken Spin Rolls + 1 Toasted BBQ Club Sandwich + 1L Soft Drink.", imageUrl: "/images/roll-sandwich.jpg", basePrice: 950, compareAtPrice: 1120, isDeal: true, badge: "Duo Box", sortOrder: 4, addonGroupSlugs: ["deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-5-crown-crust-special", name: "DFC Deal 5 — Crown Crust Duo", description: "1 Medium Crown Crust Pizza + 6 Hot Wings + Regular Fries + 1L Chilled Drink.", imageUrl: "/images/pizza-crown.jpg", basePrice: 1390, compareAtPrice: 1650, isFeatured: true, isPopular: true, isDeal: true, badge: "Crown Special", sortOrder: 5, addonGroupSlugs: ["deal-pizza-flavor", "deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-6-medium-pizza-zinger", name: "DFC Deal 6 — Pizza & Double Zinger", description: "1 Medium Signature Pizza + 2 Crispy Zinger Burgers + 1.5L Soft Drink.", imageUrl: "/images/deal-family-feast.jpg", basePrice: 1580, compareAtPrice: 1890, isDeal: true, badge: "Popular", sortOrder: 6, addonGroupSlugs: ["deal-pizza-flavor", "deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-7-family-pizza-feast", name: "DFC Deal 7 — Family Double Pizza", description: "2 Large Signature Pizzas (Choose Both Flavors) + 10 Oven-Baked Wings + 1.5L Drink.", imageUrl: "/images/pizza-extreme.jpg", basePrice: 2460, compareAtPrice: 2850, isFeatured: true, isDeal: true, badge: "Family Pick", sortOrder: 7, addonGroupSlugs: ["deal-pizza-flavor", "deal-pizza-flavor-2", "deal-drink", "dip-sauces"] },
    { categorySlug: "hot-deals", slug: "dfc-deal-8-mega-family-feast", name: "DFC Deal 8 — Mega Family Feast", description: "2 Large Pizzas + 2 Zinger Burgers + 3 Crispy Chicken Pieces + Large Fries + 1.5L Drink.", imageUrl: "/images/deal-family-feast.jpg", basePrice: 2950, compareAtPrice: 3500, isFeatured: true, isPopular: true, isDeal: true, badge: "Save Rs. 550", sortOrder: 8, addonGroupSlugs: ["deal-pizza-flavor", "deal-pizza-flavor-2", "deal-drink", "dip-sauces"] },

    { categorySlug: "signature-pizzas", slug: "chicken-tikka-bbq-pizza", name: "Chicken Tikka B.B.Q.", description: "Char-grilled Pakistani chicken tikka chunks, crisp red onions, signature marinara & golden mozzarella.", imageUrl: "/images/pizza-tikka.jpg", basePrice: 550, isFeatured: true, isPopular: true, badge: "Best Seller", sortOrder: 1, variants: [{ name: 'Small (7")', price: 550, sortOrder: 1 }, { name: 'Medium (10")', price: 1050, isDefault: true, sortOrder: 2 }, { name: 'Large (13")', price: 1450, sortOrder: 3 }, { name: 'Party XL (15")', price: 1950, sortOrder: 4 }], addonGroupSlugs: ["pizza-crust", "pizza-toppings", "dip-sauces"] },
    { categorySlug: "signature-pizzas", slug: "chicken-fajita-pizza", name: "Chicken Fajita", description: "Smoky fajita-marinated chicken strips, crunchy green capsicum, onions & rich mozzarella cheese.", imageUrl: "/images/pizza-extreme.jpg", basePrice: 550, isPopular: true, sortOrder: 2, variants: [{ name: 'Small (7")', price: 550, sortOrder: 1 }, { name: 'Medium (10")', price: 1050, isDefault: true, sortOrder: 2 }, { name: 'Large (13")', price: 1450, sortOrder: 3 }, { name: 'Party XL (15")', price: 1950, sortOrder: 4 }], addonGroupSlugs: ["pizza-crust", "pizza-toppings", "dip-sauces"] },
    { categorySlug: "signature-pizzas", slug: "chicken-extreme-special-pizza", name: "Chicken Extreme Special", description: "DFC's iconic triple-flavor chicken blend with sweet capsicum, onions, tomatoes, olives & double cheese.", imageUrl: "/images/pizza-extreme.jpg", basePrice: 620, isFeatured: true, isPopular: true, isSpicy: true, badge: "DFC Signature", sortOrder: 3, variants: [{ name: 'Small (7")', price: 620, sortOrder: 1 }, { name: 'Medium (10")', price: 1180, isDefault: true, sortOrder: 2 }, { name: 'Large (13")', price: 1620, sortOrder: 3 }, { name: 'Party XL (15")', price: 2150, sortOrder: 4 }], addonGroupSlugs: ["pizza-crust", "pizza-toppings", "dip-sauces"] },
    { categorySlug: "signature-pizzas", slug: "hot-and-spicy-pizza", name: "Hot & Spicy", description: "Fiery spiced chicken, pickled jalapeños, red onions, capsicum & bubbling mozzarella.", imageUrl: "/images/pizza-tikka.jpg", basePrice: 550, isSpicy: true, badge: "Spicy", sortOrder: 4, variants: [{ name: 'Small (7")', price: 550, sortOrder: 1 }, { name: 'Medium (10")', price: 1050, isDefault: true, sortOrder: 2 }, { name: 'Large (13")', price: 1450, sortOrder: 3 }, { name: 'Party XL (15")', price: 1950, sortOrder: 4 }], addonGroupSlugs: ["pizza-crust", "pizza-toppings", "dip-sauces"] },
    { categorySlug: "signature-pizzas", slug: "chicken-supreme-pizza", name: "Chicken Supreme", description: "Loaded smoked chicken, mushrooms, black olives, onions, sweet corn & herb tomato sauce.", imageUrl: "/images/pizza-extreme.jpg", basePrice: 590, sortOrder: 5, variants: [{ name: 'Small (7")', price: 590, sortOrder: 1 }, { name: 'Medium (10")', price: 1120, isDefault: true, sortOrder: 2 }, { name: 'Large (13")', price: 1550, sortOrder: 3 }, { name: 'Party XL (15")', price: 2050, sortOrder: 4 }], addonGroupSlugs: ["pizza-crust", "pizza-toppings", "dip-sauces"] },
    { categorySlug: "signature-pizzas", slug: "cheese-lover-pizza", name: "Cheese Lover", description: "Pure indulgence — triple-layer mozzarella & aged cheddar over tangy Italian pizza sauce.", imageUrl: "/images/pizza-crown.jpg", basePrice: 520, sortOrder: 6, variants: [{ name: 'Small (7")', price: 520, sortOrder: 1 }, { name: 'Medium (10")', price: 980, isDefault: true, sortOrder: 2 }, { name: 'Large (13")', price: 1380, sortOrder: 3 }], addonGroupSlugs: ["pizza-crust", "pizza-toppings", "dip-sauces"] },

    { categorySlug: "crown-crust", slug: "dfc-royal-crown-crust", name: "Royal Crown Crust Pizza", description: "Signature cheese-stuffed golden crown bites around the rim with smoky chicken, olives & creamy drizzle.", imageUrl: "/images/pizza-crown.jpg", basePrice: 1290, isFeatured: true, isPopular: true, badge: "Crown Special", sortOrder: 1, variants: [{ name: 'Medium (10")', price: 1290, isDefault: true, sortOrder: 1 }, { name: 'Large (13")', price: 1750, sortOrder: 2 }, { name: 'Party XL (15")', price: 2290, sortOrder: 3 }], addonGroupSlugs: ["pizza-toppings", "dip-sauces"] },
    { categorySlug: "crown-crust", slug: "kabab-stuffer-supreme", name: "Kabab Stuffer Supreme", description: "Juicy chicken seekh kabab tucked inside every golden crust slice, topped with tikka chicken & jalapeños.", imageUrl: "/images/pizza-crown.jpg", basePrice: 1350, isFeatured: true, isSpicy: true, badge: "Stuffed Crust", sortOrder: 2, variants: [{ name: 'Medium (10")', price: 1350, isDefault: true, sortOrder: 1 }, { name: 'Large (13")', price: 1820, sortOrder: 2 }, { name: 'Party XL (15")', price: 2350, sortOrder: 3 }], addonGroupSlugs: ["pizza-toppings", "dip-sauces"] },
    { categorySlug: "crown-crust", slug: "malai-boti-crown-crust", name: "Malai Boti Crown Crust", description: "Creamy charcoal-kissed Malai Boti chunks, white garlic base, onions & stuffed cheese crown.", imageUrl: "/images/pizza-tikka.jpg", basePrice: 1320, badge: "Chef's Pick", sortOrder: 3, variants: [{ name: 'Medium (10")', price: 1320, isDefault: true, sortOrder: 1 }, { name: 'Large (13")', price: 1790, sortOrder: 2 }], addonGroupSlugs: ["pizza-toppings", "dip-sauces"] },

    { categorySlug: "zinger-burgers", slug: "dfc-crispy-zinger-burger", name: "DFC Crispy Zinger Burger", description: "Whole thigh fillet fried golden-flaky, crisp iceberg lettuce, cheddar cheese & house mayo in a toasted sesame bun.", imageUrl: "/images/burger-zinger.jpg", basePrice: 330, isFeatured: true, isPopular: true, badge: "Top Rated", sortOrder: 1, addonGroupSlugs: ["burger-addons", "dip-sauces"] },
    { categorySlug: "zinger-burgers", slug: "double-crunch-zinger", name: "Double Crunch Zinger", description: "Two crispy golden chicken fillets stacked with double cheddar cheese, chipotle & fresh lettuce.", imageUrl: "/images/burger-zinger.jpg", basePrice: 540, isPopular: true, isSpicy: true, badge: "Double Stack", sortOrder: 2, addonGroupSlugs: ["burger-addons", "dip-sauces"] },
    { categorySlug: "zinger-burgers", slug: "jalapeno-cheese-zinger", name: "Jalapeño Cheese Zinger", description: "Crispy Zinger topped with spicy jalapeños, melted cheddar sauce & tangy house dressing.", imageUrl: "/images/burger-zinger.jpg", basePrice: 420, isSpicy: true, sortOrder: 3, addonGroupSlugs: ["burger-addons", "dip-sauces"] },
    { categorySlug: "zinger-burgers", slug: "reggy-chicken-burger", name: "Reggy Chicken Burger", description: "Lightly spiced tender chicken patty, fresh lettuce & creamy mayo — everyday favorite.", imageUrl: "/images/burger-zinger.jpg", basePrice: 280, sortOrder: 4, addonGroupSlugs: ["burger-addons", "dip-sauces"] },
    { categorySlug: "zinger-burgers", slug: "special-chapli-burger", name: "Special Chapli Burger", description: "Desi-spiced char-grilled chapli patty, fresh tomato, red onion & mint-garlic sauce in a toasted bun.", imageUrl: "/images/burger-zinger.jpg", basePrice: 300, isSpicy: true, sortOrder: 5, addonGroupSlugs: ["burger-addons", "dip-sauces"] },

    { categorySlug: "fried-chicken-wings", slug: "dfc-crispy-fried-chicken", name: "DFC Crispy Fried Chicken", description: "Signature Delhi Fried Chicken pieces — juicy inside, extra-crispy seasoned golden skin outside.", imageUrl: "/images/fried-chicken-wings.jpg", basePrice: 440, isFeatured: true, isPopular: true, badge: "Signature", sortOrder: 1, variants: [{ name: "2 Pieces (Leg + Thigh)", price: 440, isDefault: true, sortOrder: 1 }, { name: "4 Pieces Meal Box", price: 840, sortOrder: 2 }, { name: "9 Pieces Family Bucket", price: 1790, sortOrder: 3 }], addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "fried-chicken-wings", slug: "oven-baked-wings", name: "Oven-Baked BBQ Wings", description: "Tender chicken wings slow-baked in smoky BBQ glaze, served piping hot with garlic mayo dip.", imageUrl: "/images/fried-chicken-wings.jpg", basePrice: 420, isPopular: true, sortOrder: 2, variants: [{ name: "6 Pieces", price: 420, isDefault: true, sortOrder: 1 }, { name: "10 Pieces", price: 660, sortOrder: 2 }], addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "fried-chicken-wings", slug: "crispy-hot-wings", name: "Crispy Hot Wings", description: "Golden crispy spiced wings with a bold fiery crunch and chilled dip.", imageUrl: "/images/fried-chicken-wings.jpg", basePrice: 400, isSpicy: true, sortOrder: 3, variants: [{ name: "6 Pieces", price: 400, isDefault: true, sortOrder: 1 }, { name: "10 Pieces", price: 640, sortOrder: 2 }], addonGroupSlugs: ["dip-sauces"] },

    { categorySlug: "rolls-pasta", slug: "chicken-spin-rolls", name: "Chicken Paratha Spin Rolls (4 Pcs)", description: "Oven-baked golden dough rolls stuffed with spiced BBQ chicken, cheese & creamy garlic sauce.", imageUrl: "/images/roll-sandwich.jpg", basePrice: 490, isPopular: true, badge: "4 Pcs", sortOrder: 1, addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "rolls-pasta", slug: "bbq-club-sandwich", name: "Grilled BBQ Club Sandwich", description: "Triple-decker toasted sandwich loaded with smoked BBQ chicken, cheese, crisp veggies & regular fries.", imageUrl: "/images/roll-sandwich.jpg", basePrice: 480, sortOrder: 2, addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "rolls-pasta", slug: "creamy-chicken-alfredo-pasta", name: "Creamy Chicken Alfredo Pasta", description: "Penne pasta folded in velvety parmesan cream sauce, grilled chicken & oven-melted mozzarella top.", imageUrl: "/images/pasta-fries.jpg", basePrice: 680, isFeatured: true, isPopular: true, badge: "Baked Hot", sortOrder: 3, addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "rolls-pasta", slug: "loaded-pizza-fries", name: "Loaded Cheese Pizza Fries", description: "Crispy fries smothered in pizza sauce, chicken tikka chunks, olives, jalapeños & bubbling cheese.", imageUrl: "/images/pasta-fries.jpg", basePrice: 520, isPopular: true, isSpicy: true, badge: "Crowd Favorite", sortOrder: 4, addonGroupSlugs: ["dip-sauces"] },

    { categorySlug: "sides-beverages", slug: "masala-golden-fries", name: "Crispy Masala Fries", description: "Golden skin-on French fries dusted with signature DFC chatpata masala.", imageUrl: "/images/pasta-fries.jpg", basePrice: 200, sortOrder: 1, variants: [{ name: "Regular", price: 200, isDefault: true, sortOrder: 1 }, { name: "Large Bucket", price: 340, sortOrder: 2 }], addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "sides-beverages", slug: "garlic-bread-supreme", name: "Cheesy Garlic Bread (4 Pcs)", description: "Warm herbed garlic bread topped with melted mozzarella and oregano.", imageUrl: "/images/roll-sandwich.jpg", basePrice: 320, sortOrder: 2, addonGroupSlugs: ["dip-sauces"] },
    { categorySlug: "sides-beverages", slug: "chilled-soft-drink", name: "Chilled Soft Drink", description: "Ice-cold carbonated refreshment served with your meal.", imageUrl: "/images/hero-zinger-combo.jpg", basePrice: 120, sortOrder: 3, variants: [{ name: "Regular (345ml)", price: 120, isDefault: true, sortOrder: 1 }, { name: "500ml Bottle", price: 160, sortOrder: 2 }, { name: "1.5 Litre Family Bottle", price: 260, sortOrder: 3 }], addonGroupSlugs: ["deal-drink"] },
  ];

  for (const p of products) {
    const categoryId = catMap[p.categorySlug];
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    let productId: string;
    if (existing) {
      await prisma.productVariant.deleteMany({ where: { productId: existing.id } });
      await prisma.productAddonGroup.deleteMany({ where: { productId: existing.id } });
      const updated = await prisma.product.update({
        where: { id: existing.id },
        data: {
          categoryId,
          name: p.name,
          description: p.description,
          imageUrl: p.imageUrl,
          basePrice: p.basePrice,
          compareAtPrice: p.compareAtPrice ?? null,
          isFeatured: p.isFeatured ?? false,
          isPopular: p.isPopular ?? false,
          isDeal: p.isDeal ?? false,
          isSpicy: p.isSpicy ?? false,
          badge: p.badge ?? null,
          sortOrder: p.sortOrder,
          variants: p.variants ? { create: p.variants } : undefined,
        },
      });
      productId = updated.id;
    } else {
      const created = await prisma.product.create({
        data: {
          categoryId,
          slug: p.slug,
          name: p.name,
          description: p.description,
          imageUrl: p.imageUrl,
          basePrice: p.basePrice,
          compareAtPrice: p.compareAtPrice ?? null,
          isFeatured: p.isFeatured ?? false,
          isPopular: p.isPopular ?? false,
          isDeal: p.isDeal ?? false,
          isSpicy: p.isSpicy ?? false,
          badge: p.badge ?? null,
          sortOrder: p.sortOrder,
          variants: p.variants ? { create: p.variants } : undefined,
        },
      });
      productId = created.id;
    }

    if (p.addonGroupSlugs?.length) {
      for (let i = 0; i < p.addonGroupSlugs.length; i++) {
        const gid = groupMap[p.addonGroupSlugs[i]];
        if (gid) {
          await prisma.productAddonGroup.create({
            data: { productId, addonGroupId: gid, sortOrder: i + 1 },
          });
        }
      }
    }
  }

  // 10. Coupons
  const coupons = [
    { code: "DFC10", title: "10% Off Your Order", discountType: "PERCENT", discountValue: 10, minOrderAmount: 600, maxDiscount: 350, usageLimit: 500, isActive: true },
    { code: "WELCOME100", title: "Rs. 100 Off First Order", discountType: "FLAT", discountValue: 100, minOrderAmount: 500, maxDiscount: 100, usageLimit: 1000, isActive: true },
    { code: "FAMILY250", title: "Rs. 250 Off Family Orders", discountType: "FLAT", discountValue: 250, minOrderAmount: 1800, maxDiscount: 250, usageLimit: 300, isActive: true },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: c, create: c });
  }

  // 11. Sample Multi-Branch Orders with GPS Pins & Riders
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const now = Date.now();
    const sampleProducts = await prisma.product.findMany({ take: 6 });
    const p0 = sampleProducts[0];
    const p1 = sampleProducts[1] ?? p0;
    const p2 = sampleProducts[2] ?? p0;

    await prisma.order.create({
      data: {
        orderNumber: "DFC-1001",
        branchId: branch1.id,
        riderId: depalpurRider1Id,
        orderType: "DELIVERY",
        status: "DELIVERED",
        paymentMethod: "COD",
        paymentStatus: "PAID",
        customerName: "Hamza Wattoo",
        customerPhone: "0300-4412890",
        deliveryArea: "Model Town & Housing Colony",
        deliveryAddress: "House 14-B, Street 3, Model Town, Depalpur",
        landmark: "Near Masjid Bilal",
        customerLat: 30.6789,
        customerLng: 73.6531,
        distanceKm: 0.7,
        riderName: "Ali Raza",
        riderPhone: "0312-6654321",
        subtotal: 1580,
        deliveryFee: 100,
        discount: 100,
        couponCode: "WELCOME100",
        total: 1580,
        source: "FLUTTER_APP",
        estimatedMins: 25,
        rating: 5,
        ratingComment: "Super fast delivery and piping hot Crown Crust!",
        createdAt: new Date(now - 1000 * 60 * 140),
        statusHistory: JSON.stringify([
          { status: "PENDING", timestamp: new Date(now - 1000 * 60 * 140).toISOString() },
          { status: "CONFIRMED", timestamp: new Date(now - 1000 * 60 * 135).toISOString() },
          { status: "PREPARING", timestamp: new Date(now - 1000 * 60 * 128).toISOString() },
          { status: "OUT_FOR_DELIVERY", timestamp: new Date(now - 1000 * 60 * 112).toISOString(), note: "Rider Ali Raza dispatched" },
          { status: "DELIVERED", timestamp: new Date(now - 1000 * 60 * 98).toISOString() },
        ]),
        items: {
          create: [
            {
              productId: p0.id,
              productName: "DFC Deal 6 — Pizza & Double Zinger",
              productImage: "/images/deal-family-feast.jpg",
              unitPrice: 1580,
              quantity: 1,
              selectedAddons: JSON.stringify([
                { groupName: "Choose Pizza Flavor", optionName: "Chicken Tikka B.B.Q.", priceDelta: 0 },
                { groupName: "Choose Cold Drink", optionName: "Pepsi", priceDelta: 0 },
              ]),
              lineTotal: 1580,
            },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNumber: "DFC-1002",
        branchId: branch1.id,
        riderId: depalpurRider2Id,
        orderType: "DELIVERY",
        status: "OUT_FOR_DELIVERY",
        paymentMethod: "COD",
        paymentStatus: "UNPAID",
        customerName: "Ayesha Tariq",
        customerPhone: "0321-7789012",
        deliveryArea: "Okara Road & Kachehry Chowk",
        deliveryAddress: "Flat 4, Al-Rehman Plaza, Okara Road, Depalpur",
        landmark: "Opposite Tehsil Courts",
        customerLat: 30.6761,
        customerLng: 73.6435,
        distanceKm: 0.6,
        riderName: "Bilal Ahmed",
        riderPhone: "0301-8899001",
        subtotal: 1990,
        deliveryFee: 80,
        discount: 0,
        total: 2070,
        source: "WEB",
        estimatedMins: 25,
        createdAt: new Date(now - 1000 * 60 * 28),
        statusHistory: JSON.stringify([
          { status: "PENDING", timestamp: new Date(now - 1000 * 60 * 28).toISOString() },
          { status: "CONFIRMED", timestamp: new Date(now - 1000 * 60 * 25).toISOString() },
          { status: "PREPARING", timestamp: new Date(now - 1000 * 60 * 20).toISOString() },
          { status: "OUT_FOR_DELIVERY", timestamp: new Date(now - 1000 * 60 * 7).toISOString(), note: "Rider Bilal Ahmed dispatched" },
        ]),
        items: {
          create: [
            {
              productId: p1.id,
              productName: "Royal Crown Crust Pizza",
              productImage: "/images/pizza-crown.jpg",
              variantName: 'Large (13")',
              unitPrice: 1750,
              quantity: 1,
              selectedAddons: JSON.stringify([
                { groupName: "Signature Dipping Sauces", optionName: "DFC Garlic Mayo Dip", priceDelta: 70 },
              ]),
              lineTotal: 1820,
            },
            {
              productId: p2.id,
              productName: "Chilled Soft Drink",
              productImage: "/images/hero-zinger-combo.jpg",
              variantName: "500ml Bottle",
              unitPrice: 170,
              quantity: 1,
              selectedAddons: JSON.stringify([]),
              lineTotal: 170,
            },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNumber: "DFC-1003",
        branchId: branch1.id,
        orderType: "DELIVERY",
        status: "PENDING",
        paymentMethod: "COD",
        paymentStatus: "UNPAID",
        customerName: "Zainab Gill",
        customerPhone: "0333-9012345",
        deliveryArea: "Kasur Road & Main Bazar",
        deliveryAddress: "Shop 8, Al-Madina Market, Kasur Road, Depalpur",
        landmark: "Near Allied Bank",
        customerLat: 30.6712,
        customerLng: 73.6552,
        distanceKm: 0.7,
        subtotal: 1080,
        deliveryFee: 100,
        discount: 0,
        total: 1180,
        source: "WEB",
        estimatedMins: 30,
        createdAt: new Date(now - 1000 * 60 * 4),
        statusHistory: JSON.stringify([
          { status: "PENDING", timestamp: new Date(now - 1000 * 60 * 4).toISOString() },
        ]),
        items: {
          create: [
            {
              productId: p0.id,
              productName: "DFC Deal 1 — Zinger Value Box",
              productImage: "/images/burger-zinger.jpg",
              unitPrice: 540,
              quantity: 2,
              selectedAddons: JSON.stringify([
                { groupName: "Choose Cold Drink", optionName: "Pepsi", priceDelta: 0 },
              ]),
              lineTotal: 1080,
            },
          ],
        },
      },
    });

    // Branch 2 (Okara) sample order — demonstrates strict branch isolation!
    await prisma.order.create({
      data: {
        orderNumber: "DFC-1004",
        branchId: branch2.id,
        riderId: okaraRider1Id,
        orderType: "DELIVERY",
        status: "PREPARING",
        paymentMethod: "JAZZCASH",
        paymentStatus: "PAID",
        paymentReference: "JC-991042",
        customerName: "Saad Chaudhry",
        customerPhone: "0302-8811223",
        deliveryArea: "Faisalabad Road & Shell Pump",
        deliveryAddress: "House 22, Block C, Shadman Town, Okara",
        landmark: "Near Shell Pump",
        customerLat: 30.8124,
        customerLng: 73.4512,
        distanceKm: 0.7,
        riderName: "Salman Tariq",
        riderPhone: "0321-5543210",
        subtotal: 1390,
        deliveryFee: 90,
        discount: 139,
        couponCode: "DFC10",
        total: 1341,
        source: "FLUTTER_APP",
        estimatedMins: 30,
        createdAt: new Date(now - 1000 * 60 * 14),
        statusHistory: JSON.stringify([
          { status: "PENDING", timestamp: new Date(now - 1000 * 60 * 14).toISOString() },
          { status: "CONFIRMED", timestamp: new Date(now - 1000 * 60 * 11).toISOString() },
          { status: "PREPARING", timestamp: new Date(now - 1000 * 60 * 6).toISOString() },
        ]),
        items: {
          create: [
            {
              productId: p1.id,
              productName: "DFC Deal 5 — Crown Crust Duo",
              productImage: "/images/pizza-crown.jpg",
              unitPrice: 1390,
              quantity: 1,
              selectedAddons: JSON.stringify([
                { groupName: "Choose Pizza Flavor", optionName: "Chicken Fajita", priceDelta: 0 },
                { groupName: "Choose Cold Drink", optionName: "7Up", priceDelta: 0 },
              ]),
              lineTotal: 1390,
            },
          ],
        },
      },
    });

    // Branch 3 (Sahiwal) sample order
    await prisma.order.create({
      data: {
        orderNumber: "DFC-1005",
        branchId: branch3.id,
        orderType: "PICKUP",
        status: "CONFIRMED",
        paymentMethod: "COD",
        paymentStatus: "UNPAID",
        customerName: "Farhan Javed",
        customerPhone: "0345-6677889",
        subtotal: 2460,
        deliveryFee: 0,
        discount: 250,
        couponCode: "FAMILY250",
        total: 2210,
        source: "WEB",
        estimatedMins: 25,
        createdAt: new Date(now - 1000 * 60 * 9),
        statusHistory: JSON.stringify([
          { status: "PENDING", timestamp: new Date(now - 1000 * 60 * 9).toISOString() },
          { status: "CONFIRMED", timestamp: new Date(now - 1000 * 60 * 5).toISOString() },
        ]),
        items: {
          create: [
            {
              productId: p2.id,
              productName: "DFC Deal 7 — Family Double Pizza",
              productImage: "/images/pizza-extreme.jpg",
              unitPrice: 2460,
              quantity: 1,
              selectedAddons: JSON.stringify([
                { groupName: "Choose Pizza Flavor", optionName: "Chicken Tikka B.B.Q.", priceDelta: 0 },
                { groupName: "Choose 2nd Pizza Flavor", optionName: "Malai Boti Special", priceDelta: 80 },
              ]),
              lineTotal: 2460,
            },
          ],
        },
      },
    });
  }

  console.log("DFC Pakistan Multi-Branch seed complete!");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
