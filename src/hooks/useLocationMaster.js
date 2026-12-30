'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../lib/api'
import { MASTER_ENDPOINTS } from '../utils/endpoints'

export default function useLocationMaster() {
  const [countries, setCountries] = useState([])
  const [states, setStates] = useState([])
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchLocations = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(MASTER_ENDPOINTS.LOCATIONS, {
        params: { status: 1 },
        silent: true
      })
      const data = res.data?.data || {}
      setCountries(Array.isArray(data.countries) ? data.countries : [])
      setStates(Array.isArray(data.states) ? data.states : [])
      setCities(Array.isArray(data.cities) ? data.cities : [])
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLocations()
    const handleUpdated = () => fetchLocations()
    window.addEventListener('master-locations-updated', handleUpdated)
    return () => window.removeEventListener('master-locations-updated', handleUpdated)
  }, [fetchLocations])

  const countryOptions = useMemo(
    () => countries.map((c) => ({ value: c.name, label: c.name, id: c.id })),
    [countries]
  )

  const findCountryByValue = useCallback(
    (countryVal) => {
      if (!countryVal) return null
      const norm = String(countryVal).trim().toLowerCase()
      return countries.find((c) => c.id === countryVal || c.name.toLowerCase() === norm) || null
    },
    [countries]
  )

  const findStateByValue = useCallback(
    (stateVal) => {
      if (!stateVal) return null
      const norm = String(stateVal).trim().toLowerCase()
      return states.find((s) => s.id === stateVal || s.name.toLowerCase() === norm) || null
    },
    [states]
  )

  const getStateOptions = useCallback(
    (countryVal) => {
      const country = findCountryByValue(countryVal)
      const filtered = country
        ? states.filter((s) => String(s.country_id) === String(country.id))
        : states
      return filtered.map((s) => ({
        value: s.name,
        label: s.name,
        sublabel: !country && s.country_name ? s.country_name : undefined,
        id: s.id,
        country_id: s.country_id
      }))
    },
    [states, findCountryByValue]
  )

  const getCityOptions = useCallback(
    (stateVal, countryVal) => {
      const state = findStateByValue(stateVal)
      let filtered = cities
      if (state) {
        filtered = cities.filter((c) => String(c.state_id) === String(state.id))
      } else if (countryVal) {
        const country = findCountryByValue(countryVal)
        if (country) {
          filtered = cities.filter((c) => String(c.country_id) === String(country.id))
        }
      }
      return filtered.map((c) => ({
        value: c.name,
        label: c.name,
        sublabel: !state && c.state_name ? c.state_name : undefined,
        id: c.id,
        state_id: c.state_id
      }))
    },
    [cities, findStateByValue, findCountryByValue]
  )

  const cityOptions = useMemo(
    () =>
      cities.map((c) => ({
        value: c.name,
        label: c.name,
        sublabel: [c.state_name, c.country_name].filter(Boolean).join(', ') || undefined,
        id: c.id
      })),
    [cities]
  )

  return {
    countries,
    states,
    cities,
    loading,
    countryOptions,
    cityOptions,
    getStateOptions,
    getCityOptions,
    refreshLocations: fetchLocations
  }
}
