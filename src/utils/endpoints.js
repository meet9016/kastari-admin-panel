export const NAVBAR_ENDPOINTS = {
  GET_LIST: '/navbar',
  CREATE: '/navbar',
  UPDATE: (id) => `/navbar/${id}`,
  DELETE: (id) => `/navbar/${id}`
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
  HOME: '/public/home'
}

export default {
  AUTH: AUTH_ENDPOINTS,
  NAVBAR: NAVBAR_ENDPOINTS,
  BANNER: BANNER_ENDPOINTS,
  ACTIVITY: ACTIVITY_ENDPOINTS,
  NEWS_EVENT: NEWS_EVENT_ENDPOINTS,
  THEME: THEME_ENDPOINTS,
  BOOKING: BOOKING_ENDPOINTS,
  PUBLIC: PUBLIC_ENDPOINTS
}
