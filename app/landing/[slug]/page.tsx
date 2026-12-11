import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getPublishedWebsiteTeamMembers } from "@/lib/sanity/team";
import { getPublishedGalleryAlbumBySlug } from "@/lib/sanity/gallery";
import { getCampaignParentReviews, PARENT_REVIEW_ALBUM_SLUG } from "@/lib/website/parentReviews";
import LandingPageExperience from "@/components/growth/LandingPageExperience";
import AdmissionsCampaign from "@/components/admissions/AdmissionsCampaign";
import { ADMISSIONS_CAMPAIGN_SLUG, ADMISSIONS_CAMPAIGN_IMAGE, getAdmissionsEnquiry, getAdmissionsMessageTheme, getAdmissionsCampaignMetadata } from "@/lib/website/admissionsCampaign";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";
import { isIndexableLandingContent } from "@/lib/website/landingIndexing";

export const dynamic = "force-dynamic";

async function pageData(slug: string) {
  return prisma.landingPage.findFirst({ where: { slug, status: "PUBLISHED" }, include: { variants: { where: { active: true }, orderBy: { variantKey: "asc" } }, experiments: { where: { status: "RUNNING" }, include: { variants: { include: { variant: true } } }, orderBy: { startedAt: "desc" }, take: 1 } } });
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await pageData(slug);
  if (!page) return {};
  if (slug === ADMISSIONS_CAMPAIGN_SLUG) {
    const { title, description } = getAdmissionsCampaignMetadata(await searchParams);
    return {
      title: { absolute: title },
      description,
      alternates: { canonical: site.url + "/landing/" + page.slug },
      robots: { index: false, follow: true },
      openGraph: { title, description, url: site.url + "/landing/" + page.slug, images: [{ url: ADMISSIONS_CAMPAIGN_IMAGE, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title, description, images: [ADMISSIONS_CAMPAIGN_IMAGE] },
    };
  }
  const indexable = isIndexableLandingContent(page.content);
  return { title: page.seoTitle, description: page.metaDescription, alternates: { canonical: `${site.url}/landing/${page.slug}` }, robots: { index: indexable, follow: indexable } };
}

export default async function ManagedLandingPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug } = await params;
  const page = await pageData(slug);
  if (!page) notFound();
  if (slug === ADMISSIONS_CAMPAIGN_SLUG) {
    const [query, teamMembers, reviewAlbum] = await Promise.all([searchParams, getPublishedWebsiteTeamMembers(), getPublishedGalleryAlbumBySlug(PARENT_REVIEW_ALBUM_SLUG)]);
    return <AdmissionsCampaign landingPageId={page.id} teamMembers={teamMembers} parentReviewVideos={getCampaignParentReviews(reviewAlbum?.media)} messageTheme={getAdmissionsMessageTheme(query)} {...getAdmissionsEnquiry(query)} />;
  }
  return (
    <LandingPageExperience
      page={{
        id: page.id,
        slug: page.slug,
        name: page.name,
        pageType: page.pageType,
        content: page.content as Record<string, unknown>,
      }}
      variants={page.variants.map((item) => ({
        id: item.id,
        variantKey: item.variantKey,
        name: item.name,
        content: item.content as Record<string, unknown>,
        allocation: item.allocation,
      }))}
      experiment={
        page.experiments[0]
          ? {
              id: page.experiments[0].id,
              variants: page.experiments[0].variants.map((item) => ({
                allocation: item.allocation,
                variant: {
                  id: item.variant.id,
                  variantKey: item.variant.variantKey,
                  name: item.variant.name,
                  content: item.variant.content as Record<string, unknown>,
                  allocation: item.variant.allocation,
                },
              })),
            }
          : null
      }
    />
  );
}

