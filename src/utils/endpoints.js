export const NAVBAR_ENDPOINTS = {
  GET_LIST: '/navbar',
  CREATE: '/navbar',
  UPDATE: (id) => `/navbar/${id}`,
  DELETE: (id) => `/navbar/${id}`
}

export const ABOUT_US_ENDPOINTS = {
  GET: '/about-us',
  UPDATE: '/about-us'
}

export const CONTACT_US_ENDPOINTS = {
  GET: '/contact-us',
  UPDATE: '/contact-us'
}

export const MANAGEMENT_ENDPOINTS = {
  GET_LIST: '/management',
  CREATE: '/management',
  UPDATE: (id) => `/management/${id}`,
  DELETE: (id) => `/management/${id}`,
  GET_PAGE: (category) => `/management/pages/${category}`,
  UPDATE_PAGE: (category) => `/management/pages/${category}`
}

export const BANNER_ENDPOINTS = {
  GET_LIST: '/banners',
  CREATE: '/banners',
  UPDATE: (id) => `/banners/${id}`,
  DELETE: (id) => `/banners/${id}`
}

export const ACTIVITY_ENDPOINTS = {
  GET_LIST: '/activities',
  CREATE: '/activities',
  UPDATE: (id) => `/activities/${id}`,
  DELETE: (id) => `/activities/${id}`
}

export const ACTIVITY_PAGE_ENDPOINTS = {
  GET_LIST: '/activity-pages',
  GET_BY_SLUG: (slug) => `/activity-pages/${slug}`,
  SAVE_META: (slug) => `/activity-pages/${slug}`,
  ADD_ITEM: (slug) => `/activity-pages/${slug}/items`,
  UPDATE_ITEM: (slug, itemId) => `/activity-pages/${slug}/items/${itemId}`,
  DELETE_ITEM: (slug, itemId) => `/activity-pages/${slug}/items/${itemId}`
}

export const NEWS_EVENT_ENDPOINTS = {
  GET_LIST: '/news-events',
  CREATE: '/news-events',
  UPDATE: (id) => `/news-events/${id}`,
  DELETE: (id) => `/news-events/${id}`
}

export const POLL_ENDPOINTS = {
  GET_LIST: '/polls',
  CREATE: '/polls',
  UPDATE: (id) => `/polls/${id}`,
  STATUS: (id) => `/polls/${id}/status`,
  DELETE: (id) => `/polls/${id}`
}

export const THEME_ENDPOINTS = {
  GET_THEME: '/get_app_theme',
  UPDATE_THEME: '/update_app_theme'
}

export const AUTH_ENDPOINTS = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  ME: '/auth/me',
  FORGOT_PASSWORD: '/auth/forgot-password',
  ADMIN_LOGIN: '/admin_login'
}

export const BOOKING_ENDPOINTS = {
  GET_PLACES: '/bookings/places',
  AVAILABILITY: '/bookings/availability',
  MY_BOOKINGS: '/bookings/my',
  CREATE: '/bookings',
  CANCEL: (id) => `/bookings/${id}/cancel`,
  ADMIN_LIST: '/bookings',
  ADMIN_STATUS: (id) => `/bookings/${id}/status`,
  ADMIN_DELETE: (id) => `/bookings/${id}`
}

export const PUBLIC_ENDPOINTS = {
  HOME: '/public/home',
  ABOUT_US: '/public/about-us',
  CONTACT_US: '/public/contact-us',
  MANAGEMENT: (category) => `/public/management/${category}`,
  ACTIVITY_PAGE: (slug) => `/public/activity-pages/${slug}`
}

export const MEMBER_ENDPOINTS = {
  GET_LIST: '/members',
  GET_BY_ID: (id) => `/members/${id}`,
  CREATE: '/members',
  UPDATE: (id) => `/members/${id}`,
  UPDATE_REG_STATUS: (id) => `/members/${id}/registration-status`,
  TOGGLE_STATUS: (id) => `/members/${id}/status`,
  DELETE: (id) => `/members/${id}`,
  FAMILIES: '/members/families'
}

export const MATRIMONIAL_ENDPOINTS = {
  GET_LIST: '/matrimonial',
  CREATE: '/matrimonial',
  UPDATE: (id) => `/matrimonial/${id}`,
  APPROVAL: (id) => `/matrimonial/${id}/approval`,
  DELETE: (id) => `/matrimonial/${id}`
}

export const BUSINESS_ENDPOINTS = {
  GET_LIST: '/businesses',
  CREATE: '/businesses',
  UPDATE: (id) => `/businesses/${id}`,
  APPROVAL: (id) => `/businesses/${id}/approval`,
  DELETE: (id) => `/businesses/${id}`
}

export const JOB_ENDPOINTS = {
  GET_LIST: '/jobs',
  CREATE: '/jobs',
  UPDATE: (id) => `/jobs/${id}`,
  APPROVAL: (id) => `/jobs/${id}/approval`,
  DELETE: (id) => `/jobs/${id}`
}

export const DONOR_ENDPOINTS = {
  GET_LIST: '/donors',
  CREATE: '/donors',
  UPDATE: (id) => `/donors/${id}`,
  DELETE: (id) => `/donors/${id}`
}

export const COMMUNITY_REQUEST_ENDPOINTS = {
  GET_LIST: '/community-requests',
  CREATE: '/community-requests',
  UPDATE: (id) => `/community-requests/${id}`,
  UPDATE_STATUS: (id) => `/community-requests/${id}/status`,
  DELETE: (id) => `/community-requests/${id}`
}

export const NOTIFICATION_ENDPOINTS = {
  GET_LIST: '/notifications',
  SEND: '/notifications',
  DELETE: (id) => `/notifications/${id}`
}

export const REPORT_ENDPOINTS = {
  SUMMARY: '/reports/summary',
  EXPORT: (type) => `/reports/export/${type}`
}

export const ROLE_ENDPOINTS = {
  PERMISSIONS: '/roles/permissions',
  GET_LIST: '/roles',
  CREATE: '/roles',
  UPDATE: (id) => `/roles/${id}`,
  DELETE: (id) => `/roles/${id}`,
  ADMIN_USERS: '/roles/admin-users',
  CREATE_ADMIN: '/register_admin',
  UPDATE_ADMIN: (id) => `/roles/admin-users/${id}`,
  DELETE_ADMIN: (id) => `/roles/admin-users/${id}`,
  GET_APP_SETTINGS: '/roles/app-settings',
  UPDATE_APP_SETTINGS: '/roles/app-settings'
}

export const MASTER_ENDPOINTS = {
  LOCATIONS: '/master/locations',
  COUNTRIES: '/master/countries',
  COUNTRY_BY_ID: (id) => `/master/countries/${id}`,
  STATES: '/master/states',
  STATE_BY_ID: (id) => `/master/states/${id}`,
  CITIES: '/master/cities',
  CITY_BY_ID: (id) => `/master/cities/${id}`
}

export const MEMBER_PORTAL_ENDPOINTS = {
  OVERVIEW: '/member-portal/overview',
  PROFILE: '/member-portal/profile',
  DIRECTORY: '/member-portal/directory',
  DIRECTORY_ADD_MEMBER: '/member-portal/directory/members',
  DIRECTORY_MEMBER_BY_ID: (id) => `/member-portal/directory/members/${id}`,
  FAMILY: '/member-portal/family',
  FAMILY_REQUESTS: '/member-portal/family/requests',
  FAMILY_REQUEST_RESPOND: (id) => `/member-portal/family/requests/${id}`,
  MATRIMONIAL: '/member-portal/matrimonial',
  MATRIMONIAL_BIODATA: '/member-portal/matrimonial/biodata',
  MATRIMONIAL_BIODATA_BY_ID: (id) => `/member-portal/matrimonial/biodata/${id}`,
  MATRIMONIAL_INTERESTS: '/member-portal/matrimonial/interests',
  MATRIMONIAL_INTEREST_RESPOND: (id) => `/member-portal/matrimonial/interests/${id}`,
  COMMUNITY: '/member-portal/community',
  EVENT_RSVP: '/member-portal/community/rsvp',
  POSTS: '/member-portal/community/posts',
  POST_LIKE: (id) => `/member-portal/community/posts/${id}/like`,
  POST_COMMENT: (id) => `/member-portal/community/posts/${id}/comment`,
  POLLS: '/member-portal/community/polls',
  POLL_VOTE: (id) => `/member-portal/community/polls/${id}/vote`,
  REQUESTS: '/member-portal/community/requests',
  BUSINESS_CAREER: '/member-portal/business-career',
  BUSINESSES: '/member-portal/businesses',
  BUSINESS_BY_ID: (id) => `/member-portal/businesses/${id}`,
  JOBS: '/member-portal/jobs',
  JOB_BY_ID: (id) => `/member-portal/jobs/${id}`,
  JOB_APPLY: (id) => `/member-portal/jobs/${id}/apply`,
  COMMITTEE_DONORS: '/member-portal/committee-donors',
  DONATION_REQUESTS: '/member-portal/donation-requests'
}

export default {
  AUTH: AUTH_ENDPOINTS,
  NAVBAR: NAVBAR_ENDPOINTS,
  ABOUT_US: ABOUT_US_ENDPOINTS,
  CONTACT_US: CONTACT_US_ENDPOINTS,
  MANAGEMENT: MANAGEMENT_ENDPOINTS,
  BANNER: BANNER_ENDPOINTS,
  ACTIVITY: ACTIVITY_ENDPOINTS,
  ACTIVITY_PAGE: ACTIVITY_PAGE_ENDPOINTS,
  NEWS_EVENT: NEWS_EVENT_ENDPOINTS,
  POLLS: POLL_ENDPOINTS,
  THEME: THEME_ENDPOINTS,
  BOOKING: BOOKING_ENDPOINTS,
  PUBLIC: PUBLIC_ENDPOINTS,
  MEMBERS: MEMBER_ENDPOINTS,
  MATRIMONIAL: MATRIMONIAL_ENDPOINTS,
  BUSINESSES: BUSINESS_ENDPOINTS,
  JOBS: JOB_ENDPOINTS,
  DONORS: DONOR_ENDPOINTS,
  COMMUNITY_REQUESTS: COMMUNITY_REQUEST_ENDPOINTS,
  NOTIFICATIONS: NOTIFICATION_ENDPOINTS,
  REPORTS: REPORT_ENDPOINTS,
  ROLES: ROLE_ENDPOINTS,
  MASTER: MASTER_ENDPOINTS,
  MEMBER_PORTAL: MEMBER_PORTAL_ENDPOINTS
}
