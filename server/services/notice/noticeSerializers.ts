import type { notices } from '~~/server/db/schema'
import { buildImageUrl } from '#layers/base/server/utils/imageUrl'
import { adToBsStr, formatNaturalTime } from '#layers/base/server/utils/nepdate'
import { resolveNoticeUrl } from '#layers/base/server/utils/excerpt'

type NoticeListInput = {
  title: string
  slug: string
  content?: string
  bsDate?: string | null
  thumbnail?: string | null
  createdAt: Date
  organizationName?: string | null
  organizationSlug?: string | null
}

function getNoticeDate(notice: { createdAt: Date }) {
  return notice.createdAt
}

function toOrganizationObj(notice: NoticeListInput) {
  if (!notice.organizationSlug || !notice.organizationName) {
    return undefined
  }
  return {
    slug: notice.organizationSlug,
    name: notice.organizationName,
  }
}

export function toNoticeListItem(notice: NoticeListInput) {
  const date = getNoticeDate(notice)
  return {
    title: notice.title,
    natural_time: formatNaturalTime(date),
    bs_date: notice.bsDate || adToBsStr(date),
    thumbnail: buildImageUrl(notice.thumbnail, 'snippet'),
    slug: notice.slug,
    organization_obj: toOrganizationObj(notice),
  }
}

export function toNoticeHome(notice: NoticeListInput) {
  const date = getNoticeDate(notice)
  return {
    title: notice.title,
    slug: notice.slug,
    natural_time: formatNaturalTime(date),
    organization_obj: toOrganizationObj(notice),
  }
}

export function toNoticeDetail(
  notice: typeof notices.$inferSelect,
  related: {
    organization: { name: string, slug: string } | null
    tags: { name: string, slug: string }[]
  },
) {
  const date = getNoticeDate(notice)
  return {
    title: notice.title,
    bs_date: notice.bsDate || adToBsStr(date),
    thumbnail: buildImageUrl(notice.thumbnail, 'og'),
    slug: notice.slug,
    organization_obj: related.organization
      ? { slug: related.organization.slug, name: related.organization.name }
      : undefined,
    content: notice.content,
    tags: related.tags,
    url: resolveNoticeUrl(notice.slug),
  }
}

export function toModernNoticeListItem(notice: NoticeListInput) {
  const date = getNoticeDate(notice)
  return {
    title: notice.title,
    slug: notice.slug,
    excerpt: notice.content ? notice.content.slice(0, 200) : '',
    thumbnail: buildImageUrl(notice.thumbnail, 'snippet'),
    publishedAt: date,
    bsDate: notice.bsDate || adToBsStr(date),
    organization: toOrganizationObj(notice),
  }
}

export function toModernNoticeDetail(
  notice: typeof notices.$inferSelect,
  related: {
    organization: { name: string, slug: string } | null
    tags: { name: string, slug: string }[]
  },
) {
  const date = getNoticeDate(notice)
  return {
    title: notice.title,
    slug: notice.slug,
    content: notice.content,
    bsDate: notice.bsDate || adToBsStr(date),
    thumbnail: buildImageUrl(notice.thumbnail, 'og'),
    publishedAt: date,
    organization: related.organization
      ? { slug: related.organization.slug, name: related.organization.name }
      : undefined,
    tags: related.tags,
    url: resolveNoticeUrl(notice.slug),
  }
}
