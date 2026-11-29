/**
 * Reusable documentation and video showcase metadata keyed by module title.
 *
 * Add real module documentation or video assets here (or provide them from CMS fields
 * such as `card_overview`, `business_purpose`, `documentation_intro`, `feature_details`,
 * `video_url`, `video_poster`, and `video_duration`) without changing component logic.
 *
 * Example entry:
 * 'Finance & Accounting': {
 *   overview: '...',
 *   businessPurpose: '...',
 *   documentationIntro: '...',
 *   featureDetails: {
 *     GL: '...',
 *   },
 *   video: {
 *     url: 'https://...',
 *     poster: '/files/...',
 *     duration: '03:20',
 *     title: 'Finance & Accounting Walkthrough',
 *     subtitle: '...',
 *   },
 * }
 */
export const MODULE_SHOWCASE_OVERRIDES = {}

export function tagList(tags) {
  if (!tags) return []
  return String(tags)
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

export function getModuleShowcaseData(card, index, total) {
  const title = card?.card_title || `Module ${index + 1}`
  const override = MODULE_SHOWCASE_OVERRIDES[title] || {}
  const tags = tagList(card?.card_tags)

  const overviewText = override.overview || card?.card_overview || ''
  const purposeText = override.businessPurpose || card?.business_purpose || ''
  const docIntroText = override.documentationIntro || card?.documentation_intro || ''

  const features = tags.map((tag, tagIndex) => {
    const detail = override.featureDetails?.[tag] || card?.feature_details?.[tag] || ''
    return {
      number: String(tagIndex + 1).padStart(2, '0'),
      name: tag,
      description:
        detail ||
        'Detailed documentation, configuration notes, and workflow guidance for this capability will be added here.',
      isPlaceholder: !detail,
    }
  })

  const videoUrl = override.video?.url || card?.video_url || ''
  const videoPoster = override.video?.poster || card?.video_poster || ''
  const videoDuration = override.video?.duration || card?.video_duration || 'Coming Soon'

  return {
    indexNumber: String(index + 1).padStart(2, '0'),
    totalNumber: String(Math.max(total, 1)).padStart(2, '0'),
    title,
    shortIntro: card?.card_desc || '',
    tags,
    overview:
      overviewText ||
      'A comprehensive overview of how this module streamlines daily operations and connects across your ERP workspace will appear here.',
    isOverviewPlaceholder: !overviewText,
    businessPurpose:
      purposeText ||
      'Primary business purpose, operational scope, and key measurable outcomes for this module will be documented here.',
    isPurposePlaceholder: !purposeText,
    documentationIntro:
      docIntroText ||
      'Structured capability documentation and guided workflow breakdowns for each feature area below.',
    isDocIntroPlaceholder: !docIntroText,
    features,
    video: {
      url: videoUrl,
      poster: videoPoster,
      duration: videoDuration,
      title: override.video?.title || `${title} — Product Walkthrough`,
      subtitle:
        override.video?.subtitle ||
        'Dedicated video demonstration placeholder ready for your walkthrough recording.',
      hasVideo: Boolean(videoUrl),
    },
  }
}
