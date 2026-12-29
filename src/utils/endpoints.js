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
  THEME: THEME_ENDPOINTS,
  BOOKING: BOOKING_ENDPOINTS,
  PUBLIC: PUBLIC_ENDPOINTS
}
