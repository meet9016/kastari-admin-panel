'use client'

import React from 'react'
import Link from 'next/link'
import { MapPin, Mail, Phone } from 'lucide-react'

export default function WebFooter({ siteConfig = {}, navbar = [] }) {
  const navItems = Array.isArray(navbar) ? navbar : []
  const topLinks = navItems.filter((item) => item && item.label)
  const dropdownGroups = navItems.filter(
    (item) => item && item.label && Array.isArray(item.sub_items) && item.sub_items.length > 0
  )

  const address = siteConfig.address || ''
  const email = siteConfig.email || ''
  const phone = siteConfig.phone || ''
  const mapUrl = siteConfig.map_embed_url || ''
  const copyrightText = siteConfig.copyright_text || ''
  const hasContactInfo = Boolean(address || email || phone)

  return (
    <footer id="footer-contact" className="bg-[#202020] text-white/75 pt-16">
      {(topLinks.length > 0 || dropdownGroups.length > 0 || hasContactInfo || mapUrl) && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {topLinks.length > 0 && (
              <div className="lg:col-span-3">
                <h2 className="text-[18px] text-white mb-4 font-normal">Navigation</h2>
                <ul className="space-y-1.5 text-[15px]">
                  {topLinks.map((item, idx) => (
                    <li key={item.id || `${item.label}-${idx}`}>
                      <a href={item.link || '#'} className="hover:text-[#eaa68b] transition-colors">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {dropdownGroups.length > 0 && (
              <div className="lg:col-span-3 space-y-6">
                {dropdownGroups.map((group, gIdx) => (
                  <div key={group.id || `${group.label}-${gIdx}`}>
                    <h2 className="text-[18px] text-white mb-4 font-normal">{group.label}</h2>
                    <ul className="space-y-1.5 text-[15px]">
                      {group.sub_items.map((sub, sIdx) => (
                        <li key={sub.id || `${sub.label}-${sIdx}`}>
                          <a href={sub.link || '#'} className="hover:text-[#eaa68b] transition-colors">
                            {sub.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {hasContactInfo && (
              <div className="lg:col-span-3 space-y-5 text-[15px]">
                <h2 className="text-[18px] text-white mb-4 font-normal">Contact Info.</h2>

                {address && (
                  <div>
                    <div className="font-bold text-white flex items-center gap-2 mb-0.5">
                      <MapPin className="w-4 h-4 text-[#eaa68b] shrink-0" />
                      <span>Address</span>
                    </div>
                    <p>{address}</p>
                  </div>
                )}

                {email && (
                  <div>
                    <div className="font-bold text-white flex items-center gap-2 mb-0.5">
                      <Mail className="w-4 h-4 text-[#eaa68b] shrink-0" />
                      <span>Send a Message</span>
                    </div>
                    <a href={`mailto:${email}`} className="hover:text-[#eaa68b] transition-colors">
                      {email}
                    </a>
                  </div>
                )}

                {phone && (
                  <div>
                    <div className="font-bold text-white flex items-center gap-2 mb-0.5">
                      <Phone className="w-4 h-4 text-[#eaa68b] shrink-0" />
                      <span>Make a Phone Call</span>
                    </div>
                    <a href={`tel:${phone}`} className="hover:text-[#eaa68b] transition-colors">
                      {phone}
                    </a>
                  </div>
                )}
              </div>
            )}

            {mapUrl && (
              <div className="lg:col-span-3">
                <h2 className="text-[18px] text-white mb-4 font-normal">Location</h2>
                <iframe
                  title={siteConfig.name || 'Location Map'}
                  src={mapUrl}
                  width="100%"
                  height="250"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-white/10 py-5 text-[14px]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>{copyrightText}</div>
          <Link href="/admin/login" className="text-white/60 hover:text-white transition-colors text-xs">
            Admin Login
          </Link>
        </div>
      </div>
    </footer>
  )
}
