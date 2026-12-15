import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import LandingHero from '../components/landing/LandingHero'
import LandingPlatforms from '../components/landing/LandingPlatforms'
import LandingFeatures from '../components/landing/LandingFeatures'
import LandingNew from '../components/landing/LandingNew'
import LandingProof from '../components/landing/LandingProof'

gsap.registerPlugin(ScrollTrigger)

export default function LandingPage() {
  const rootRef = useRef(null)

  useEffect(() => {
    gsap.ticker.lagSmoothing(0)
    const ctx = gsap.context((self) => {
      gsap.from('[data-hero] > *', {
        y: 18,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.08,
        clearProps: 'transform',
      })
      self.selector('section').forEach((el) => {
        gsap.from(el, {
          y: 28,
          duration: 0.55,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={rootRef} className="bg-[#eeead7] text-[#2D0000]">
      <LandingHero />
      <LandingPlatforms />
      <LandingFeatures />
      <LandingNew />
      <LandingProof />
    </div>
  )
}
