export const meUser = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Test User',
  email: 'test.user@uts.edu.au',
  role: 'RAD_USER',
  conversation_id: null,
};

export const newsItems = [
  {
    id: 2,
    title: 'UTS opens new research hub',
    description: '<p>A new research hub has opened.</p>',
    published_date: '2024-05-02T00:00:00.000Z',
    created_date: '2024-05-02T01:00:00.000Z',
  },
  {
    id: 1,
    title: 'Semester dates announced',
    description: '<p>Semester dates for next year are now available.</p>',
    published_date: '2024-05-01T00:00:00.000Z',
    created_date: '2024-05-01T01:00:00.000Z',
  },
];

// Inline SVG data URI so the network guard never sees an external image request.
const ICON =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#0f4beb"/></svg>',
  );

export const tools = [
  {
    id: 1,
    name: 'Canvas',
    icon: ICON,
    link: 'https://canvas.uts.edu.au',
    created_by: meUser.id,
    created_date: '2024-01-01T00:00:00.000Z',
    updated_by: meUser.id,
    updated_date: '2024-01-01T00:00:00.000Z',
  },
  {
    id: 2,
    name: 'Staff Connect',
    icon: ICON,
    link: 'https://staff.uts.edu.au',
    created_by: meUser.id,
    created_date: '2024-01-01T00:00:00.000Z',
    updated_by: meUser.id,
    updated_date: '2024-01-01T00:00:00.000Z',
  },
];

export const dashboardResponse = {
  user: meUser,
  news: newsItems,
  tools,
};
