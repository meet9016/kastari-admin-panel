'use client'

import React from 'react'
import Link from 'next/link'
import { MapPin, Mail, Phone } from 'lucide-react'

const NAVIGATION_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About Kshatriya Samaj', href: '/about-us' },
  { label: 'History', href: '#' },
  { label: 'Medical Facilities', href: '#' },
  { label: 'News/Events', href: '#news-events' },
  { label: 'Photo Gallery', href: '#' },
  { label: 'Contact', href: '/contact-us' }
]

const MANAGEMENT_LINKS = [
  { label: 'Shradhanjali', href: '#' },
  { label: 'Trustee & EX-President', href: '/trustee-and-ex-president' },
  { label: 'Managing Committee', href: '/managing-committee' },
  { label: 'Election Managing Committee', href: '#' }
]

const ACTIVITY_LINKS = [
  { label: 'Samuh Lagan', href: '/samuh-lagan' },
  { label: 'Digital Facility X-Ray Machine', href: '/digital-x-ray-machine' },
  { label: 'Free Eye Camp', href: '/free-eye-checkup' },
  { label: 'Election of Managing Committee', href: '#activities' },
  { label: 'Vidhyarthi Utkarsh Yojna', href: '/vidhyarthi-utkarsh-yojna' },
  { label: 'Garden', href: '#activities' }
]

export default function WebFooter({ siteConfig = {} }) {
  return (
    <footer id="footer-contact" className="bg-[#202020] text-white/75 pt-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-2">
            <h2 className="text-[18px] text-white mb-4 font-normal">Navigation</h2>
            <ul className="space-y-1.5 text-[15px]">
              {NAVIGATION_LINKS.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="hover:text-[#eaa68b] transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-[18px] text-white mb-4 font-normal">Management</h2>
            <ul className="space-y-1.5 text-[15px] mb-6">
              {MANAGEMENT_LINKS.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="hover:text-[#eaa68b] transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            <h2 className="text-[18px] text-white mb-4 font-normal">Activities</h2>
            <ul className="space-y-1.5 text-[15px]">
              {ACTIVITY_LINKS.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="hover:text-[#eaa68b] transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-5 text-[15px]">
            <h2 className="text-[18px] text-white mb-4 font-normal">Contact Info.</h2>

            <div>
              <div className="font-bold text-white flex items-center gap-2 mb-0.5">
                <MapPin className="w-4 h-4 text-[#eaa68b] shrink-0" />
                <span>Address</span>
              </div>
              <p>{siteConfig.address || 'Singapuri Wadi, Salabatpura, Surat - Gujarat.'}</p>
            </div>

            <div>
              <div className="font-bold text-white flex items-center gap-2 mb-0.5">
                <Mail className="w-4 h-4 text-[#eaa68b] shrink-0" />
                <span>Send a Message</span>
              </div>
              <a href={`mailto:${siteConfig.email || 'info@kshatriyasamaaj.org'}`} className="hover:text-[#eaa68b] transition-colors">
                {siteConfig.email || 'info@kshatriyasamaaj.org'}
              </a>
            </div>

            <div>
              <div className="font-bold text-white flex items-center gap-2 mb-0.5">
                <Phone className="w-4 h-4 text-[#eaa68b] shrink-0" />
                <span>Make a Phone Call</span>
              </div>
              <a href={`tel:${siteConfig.phone || '+91 261 2325686'}`} className="hover:text-[#eaa68b] transition-colors">
                {siteConfig.phone || '+91 261 2325686'}
              </a>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-[18px] text-white mb-4 font-normal">Contact Info.</h2>
            <iframe
              title="Shri Surat Kshatriya Samaj Trust Location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d232.5098674215465!2d72.83357498290451!3d21.185886327654952!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be04e5876e4a705%3A0xef097e0a87780ef5!2sShri%20Surat%20Kshatriya%20Samaj%20Trust!5e0!3m2!1sen!2sin!4v1795699811830!5m2!1sen!2sin"
              width="100%"
              height="250"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-white/10 py-5 text-[14px]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            {siteConfig.copyright_text || 'Copyright 2026 - Kshatriya Samaj. Designed & Developed By :'}{' '}
            <a
              href="https://www.desirationhub.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:text-[#eaa68b] transition-colors"
            >
              Desiration Hub.
            </a>
          </div>
          <Link href="/admin/login" className="text-white/60 hover:text-white transition-colors text-xs">
            Admin Login
          </Link>
        </div>
      </div>
    </footer>
  )
}
