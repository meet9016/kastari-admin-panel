import rawFaviconImg from './images/logo/favicon.png'
import rawLogoImg from './images/logo/shri-kshatriya-samaj.png'

import rawSlider1 from './images/slider/singapuri-wadi-enterance.jpg'
import rawSlider2 from './images/slider/vibrant-gated-park-promenade.jpg'
import rawSlider3 from './images/slider/community-eye-screening-camp.jpg'
import rawSlider4 from './images/slider/award-ceremony-certificate-presentation.jpg'
import rawSlider5 from './images/slider/health-care-center-facade.jpg'

import rawIconConsultation from './images/icons-color/7.png'
import rawIconChat from './images/icons-color/chat.png'
import rawIconHug from './images/icons-color/hug.png'

import rawService1 from './images/services/1.webp'
import rawService2 from './images/services/2.webp'
import rawService3 from './images/services/3.webp'
import rawService4 from './images/services/4.webp'

import rawAboutImg from './images/about-us/kshatriya-samaj.jpg'
import rawPatternD3 from './images/misc/d3.png'

import rawBlog1 from './images/blog/1.webp'
import rawBlog2 from './images/blog/2.webp'
import rawBlog3 from './images/blog/3.webp'

import rawCtaBgImg from './images/background/3.webp'

const srcOf = (asset) => (typeof asset === 'string' ? asset : asset?.src || '')

export const faviconImg = srcOf(rawFaviconImg)
export const logoImg = srcOf(rawLogoImg)

export const slider1 = srcOf(rawSlider1)
export const slider2 = srcOf(rawSlider2)
export const slider3 = srcOf(rawSlider3)
export const slider4 = srcOf(rawSlider4)
export const slider5 = srcOf(rawSlider5)

export const iconConsultation = srcOf(rawIconConsultation)
export const iconChat = srcOf(rawIconChat)
export const iconHug = srcOf(rawIconHug)

export const service1 = srcOf(rawService1)
export const service2 = srcOf(rawService2)
export const service3 = srcOf(rawService3)
export const service4 = srcOf(rawService4)

export const aboutImg = srcOf(rawAboutImg)
export const patternD3 = srcOf(rawPatternD3)

export const blog1 = srcOf(rawBlog1)
export const blog2 = srcOf(rawBlog2)
export const blog3 = srcOf(rawBlog3)

export const ctaBgImg = srcOf(rawCtaBgImg)
