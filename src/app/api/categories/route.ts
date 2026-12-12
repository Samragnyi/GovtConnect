import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import {
  createDiscoveryCategory,
  deleteDiscoveryCategory,
  listDiscoveryCategories,
  listSchemes,
} from "@/lib/db";
import { matchSchemesToCategory } from "@/lib/constants/discovery-categories";

const createCategorySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  title: z.string().trim().min(2).max(120),
  short_title: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().min(10).max(500),
  intro: z.string().trim().min(10).max(800),
  overview: z.string().trim().min(10).max(2000),
  audience: z.string().trim().min(3).max(300),
  icon_name: z.string().trim().default("LayoutGrid"),
  illustration_key: z.string().trim().default("civic"),
  subcategories: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        title: z.string().trim().min(1),
        description: z.string().trim().default(""),
        keywords: z.array(z.string()).default([]),
      })
    )
    .default([]),
  available_benefits: z.array(z.string()).default([]),
  eligibility_conditions: z.array(z.string()).default([]),
  financial_assistance_summary: z.string().trim().default(""),
  essential_documents: z.array(z.string()).default([]),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(3),
        answer: z.string().trim().min(3),
      })
    )
    .default([]),
  related_slugs: z.array(z.string()).default([]),
  match_rules: z
    .object({
      schemeCategories: z.array(z.string()).optional(),
      keywords: z.array(z.string()).optional(),
      gender: z.enum(["Any", "Female", "Male", "Other"]).optional(),
      excludeFemaleOnly: z.boolean().optional(),
      minAgeFloor: z.number().optional(),
      maxAgeCeiling: z.number().optional(),
      requireIncomeCap: z.boolean().optional(),
    })
    .default({}),
  sort_order: z.number().int().default(50),
});

export async function GET() {
  const categories = listDiscoveryCategories();
  const schemes = listSchemes();
  return NextResponse.json({
    categories: categories.map((c) => ({
      ...c,
      matchedSchemeCount: matchSchemesToCategory(schemes, c).length,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(["admin"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = createDiscoveryCategory({
      slug: d.slug,
      legacy_slug: null,
      title: d.title,
      short_title: d.short_title || d.title,
      description: d.description,
      intro: d.intro,
      overview: d.overview,
      audience: d.audience,
      icon_name: d.icon_name,
      illustration_key: d.illustration_key,
      subcategories: d.subcategories,
      available_benefits: d.available_benefits,
      eligibility_conditions: d.eligibility_conditions,
      financial_assistance_summary:
        d.financial_assistance_summary ||
        "Refer to individual schemes listed under this category for verified support details.",
      essential_documents: d.essential_documents,
      faqs: d.faqs,
      related_slugs: d.related_slugs,
      match_rules: d.match_rules,
      sort_order: d.sort_order,
      is_active: true,
    });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to create discovery category";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiUser(["admin"], request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "Missing category slug" }, { status: 400 });
  }
  const ok = deleteDiscoveryCategory(slug);
  if (!ok) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
