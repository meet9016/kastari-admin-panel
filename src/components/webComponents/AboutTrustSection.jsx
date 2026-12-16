import React, { useEffect, useRef, useState } from 'react'
import { aboutImg, patternD3 } from '../../assets/kshatriya'

const STATS = [
  { target: 65250, label: 'Number of Members' },
  { target: 12000, label: 'Patients Treated' },
  { target: 500, label: 'Programs & Events' },
  { target: 70, label: 'Number of Years' }
]

function AnimatedCounter({ target }) {
  const [value, setValue] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started.current) {
          started.current = true
          const duration = 1800
          const startTime = performance.now()
          const tick = (now) => {
            const progress = Math.min((now - startTime) / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            setValue(Math.floor(eased * target))
            if (progress < 1) requestAnimationFrame(tick)
            else setValue(target)
          }
          requestAnimationFrame(tick)
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [target])

  return <span ref={ref}>{value}</span>
}

export default function AboutTrustSection() {
  return (
    <section id="about-trust" className="relative overflow-hidden bg-[#EAF5F9] py-16 lg:py-24">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <div>
            <img
              src={aboutImg}
              alt="Shri Surat Kshatriya Samaj Trust"
              className="w-full rounded-[16px] shadow-sm"
            />
          </div>

          <div className="lg:pr-4">
            <div className="ks-subtitle">About Me</div>
            <h2 className="text-3xl sm:text-4xl lg:text-[46px] leading-[1.18] text-[#363F4B] mb-5">
              About Shri Surat Kshatriya Samaj Trust
            </h2>
            <div className="space-y-4 text-[16px] leading-[30px] text-[#414b5a]">
              <p>
                Established in 1961, Shri Surat Kshatriya Samaj Trust has a rich legacy of community service, unity, and social development.
              </p>
              <p>
                Over the years, the Trust has grown into a strong platform dedicated to bringing the community together. Continuing this successful journey, the Trust has taken a new initiative by introducing a website with the vision of bringing all community members, information, activities, and services under one roof.
              </p>
              <p>
                The primary objective of this initiative is to strengthen community connections, promote unity, share important information, and make it easier for members to stay informed and connected through a single digital platform.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 lg:mt-20 grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <h3 className="text-[40px] sm:text-[48px] leading-tight text-[#363F4B] mb-1 font-normal">
                <AnimatedCounter target={stat.target} />+
              </h3>
              <p className="text-[15px] text-[#414b5a]">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      <img
        src={patternD3}
        alt="Pattern"
        className="hidden md:block absolute w-1/5 right-0 -bottom-24 z-0 pointer-events-none select-none"
      />
    </section>
  )
}
