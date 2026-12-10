import React from "react";
import { prisma } from "@/lib/prisma";
import { serializeBranch, serializeCategories } from "@/lib/serializers";
import { StorefrontClient } from "@/components/storefront/StorefrontClient";
import type { StoreSettingsDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [storeRecord, branches, banners, categories] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
    prisma.branch.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        deliveryAreas: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
        _count: { select: { orders: true, riders: true, deliveryAreas: true } },
      },
    }),
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        products: {
          where: { isAvailable: true },
          orderBy: { sortOrder: "asc" },
          include: {
            category: true,
            variants: { orderBy: { sortOrder: "asc" } },
            addonGroups: {
              orderBy: { sortOrder: "asc" },
              include: {
                addonGroup: {
                  include: { options: { orderBy: { sortOrder: "asc" } } },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const store: StoreSettingsDTO = storeRecord
    ? {
        id: storeRecord.id,
        name: storeRecord.name,
        tagline: storeRecord.tagline,
        address: storeRecord.address,
        plusCode: storeRecord.plusCode,
        phonePrimary: storeRecord.phonePrimary,
        phoneSecondary: storeRecord.phoneSecondary,
        landline: storeRecord.landline,
        whatsappNumber: storeRecord.whatsappNumber,
        socialHandle: storeRecord.socialHandle,
        openingTime: storeRecord.openingTime,
        closingTime: storeRecord.closingTime,
        isOpen: storeRecord.isOpen,
        deliveryTimeMins: storeRecord.deliveryTimeMins,
        minOrderAmount: storeRecord.minOrderAmount,
        defaultDeliveryFee: storeRecord.defaultDeliveryFee,
        taxPercent: storeRecord.taxPercent,
        announcementText: storeRecord.announcementText,
      }
    : {
        id: "default",
        name: "DFC Pakistan",
        tagline: "Delhi Fried Chicken · Craft Pizza & Fast Food",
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
        announcementText: "Free delivery above Rs. 2,000 across all DFC branches",
      };

  return (
    <StorefrontClient
      store={store}
      branches={branches.map((b) => serializeBranch(b))}
      banners={banners.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        badge: b.badge,
        ctaText: b.ctaText,
        ctaCategorySlug: b.ctaCategorySlug,
        imageUrl: b.imageUrl,
        isActive: b.isActive,
        sortOrder: b.sortOrder,
      }))}
      initialCategories={serializeCategories(categories)}
    />
  );
}
