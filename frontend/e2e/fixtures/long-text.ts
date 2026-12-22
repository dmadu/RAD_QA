/** Long-text fixtures that exercise wrapping in the viewport spec. */
const LONG_URL =
  'https://www.uts.edu.au/research/very/long/path/segment/that/should/wrap/instead/of/overflowing/the/content/container/research-and-development-announcement-2025';

export const LONG_NEWS = {
  id: 1,
  title:
    'University research and development office announces an exceptionally long headline about interdisciplinary funding opportunities, partnerships and reporting obligations for the coming academic year',
  description: `A long description that must wrap within the content container on laptop and desktop widths. Read more at ${LONG_URL} before the submission deadline. Supercalifragilisticexpialidociousresearchfundingannouncementwithoutanybreakingspaces.`,
  published_date: '2025-01-15T00:00:00.000Z',
  created_date: '2025-01-15T00:00:00.000Z',
};

export const LONG_TOOL = {
  id: 1,
  name: 'Research Data Management Planning and Ethics Compliance Assistant With An Extremely Long Tool Name',
  icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22640%22 height=%22640%22%3E%3Crect width=%22640%22 height=%22640%22 fill=%22%23005%22/%3E%3C/svg%3E',
  link: LONG_URL,
  created_by: 'e2e-user',
  created_date: '2025-01-15T00:00:00.000Z',
  updated_by: 'e2e-user',
  updated_date: '2025-01-15T00:00:00.000Z',
};
