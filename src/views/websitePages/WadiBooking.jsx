'use client'

import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  MapPin,
  ChevronLeft,
  ChevronRight,
  Info,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Lock,
  ChevronDown,
  X
} from 'lucide-react'
import { AuthContext } from '../../context/AuthContext'
import { memberApi } from '../../lib/api'
import { BOOKING_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import { confirm } from '../../lib/confirm'

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

const SLOT_OPTIONS = [
  { value: 'Full Day', label: 'Full Day (08:00 AM - 12:00 AM)', short: 'Full Day' },
  { value: 'Morning', label: 'Half Day / Morning (08:00 AM - 02:00 PM)', short: 'Half Day' },
  { value: 'Evening', label: 'Evening (04:00 PM - 12:00 AM)', short: 'Evening' }
]

const formatSlotLabel = (slot) => {
  if (slot === 'Morning') return 'Half Day (Morning)'
  if (slot === 'Evening') return 'Evening'
  return slot || 'Full Day'
}

const formatSlotShort = (slot) => {
  if (slot === 'Morning') return 'Half Day'
  if (slot === 'Evening') return 'Evening'
  return slot || 'Full Day'
}

const formatDateTime = (val) => {
  if (!val) return ''
  const d = new Date(val)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

const EVENT_TYPES = [
  'Wedding',
  'Engagement',
  'Reception',
  'Social / Cultural Event',
  'Meeting / Sabha',
  'Other'
]

const STATUS_STYLES = {
  pending: {
    label: 'Pending Approval',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock
  },
  approved: {
    label: 'Approved & Booked',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2
  },
  rejected: {
    label: 'Rejected',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: XCircle
  }
}

const getInitialMonthStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const shiftMonthStr = (monthStr, delta) => {
  const [y, m] = monthStr.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const formatMonthTitle = (monthStr) => {
  const [y, m] = monthStr.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

const formatReadableDate = (dateStr) => {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

export default function WadiBooking() {
  const { user, token } = useContext(AuthContext)
  const router = useRouter()
  const pathname = usePathname() || '/book-wadi'
  const searchParams = useSearchParams()
  const isAuthenticated = Boolean(token && user)

  const initialTab = searchParams.get('tab') === 'my-bookings' && isAuthenticated ? 'my-bookings' : 'calendar'
  const [activeTab, setActiveTab] = useState(initialTab)

  const [places, setPlaces] = useState([])
  const [selectedPlaceId, setSelectedPlaceId] = useState('')
  const [month, setMonth] = useState(getInitialMonthStr)
  const [todayStr, setTodayStr] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  const [datesMap, setDatesMap] = useState({})
  const [loadingAvailability, setLoadingAvailability] = useState(true)

  const [myBookings, setMyBookings] = useState([])
  const [loadingMyBookings, setLoadingMyBookings] = useState(false)

  // Multi-date selection & Booking Modal state
  const [selectedDates, setSelectedDates] = useState([])
  const [dateSlots, setDateSlots] = useState({})
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [bookingForm, setBookingForm] = useState({
    user_name: '',
    user_mobile: '',
    user_email: '',
    slot: 'Full Day',
    event_type: 'Wedding',
    guests_count: '',
    notes: '',
    agreed: false
  })

  const [instructionsExpanded, setInstructionsExpanded] = useState(true)
  const [hoveredDate, setHoveredDate] = useState('')

  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam === 'my-bookings' && isAuthenticated) {
      setActiveTab('my-bookings')
    } else if (tabParam !== 'my-bookings') {
      setActiveTab('calendar')
    }
  }, [searchParams, isAuthenticated])

  const fetchAvailability = useCallback(async (placeId = selectedPlaceId, targetMonth = month) => {
    try {
      setLoadingAvailability(true)
      const res = await memberApi.get(BOOKING_ENDPOINTS.AVAILABILITY, {
        params: { place_id: placeId || undefined, month: targetMonth },
        silent: true
      })
      const payload = res.data?.data || res.data || {}
      const serverPlaces = Array.isArray(payload.places) ? payload.places : []
      setPlaces(serverPlaces)
      if (!placeId && payload.selected_place?.id) {
        setSelectedPlaceId(payload.selected_place.id)
      } else if (!placeId && serverPlaces[0]?.id) {
        setSelectedPlaceId(serverPlaces[0].id)
      }
      if (payload.today) setTodayStr(payload.today)
      setDatesMap(payload.dates || {})
    } catch (_) {
      setDatesMap({})
    } finally {
      setLoadingAvailability(false)
    }
  }, [selectedPlaceId, month])

  const fetchMyBookings = useCallback(async () => {
    if (!isAuthenticated) {
      setMyBookings([])
      return
    }
    try {
      setLoadingMyBookings(true)
      const res = await memberApi.get(BOOKING_ENDPOINTS.MY_BOOKINGS, { silent: true })
      setMyBookings(Array.isArray(res.data?.data) ? res.data.data : [])
    } catch (_) {
      setMyBookings([])
    } finally {
      setLoadingMyBookings(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    fetchAvailability(selectedPlaceId, month)
  }, [selectedPlaceId, month, token, user?.id])

  useEffect(() => {
    fetchMyBookings()
  }, [fetchMyBookings])

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) || places[0] || null,
    [places, selectedPlaceId]
  )

  const calendarCells = useMemo(() => {
    const [y, m] = month.split('-').map(Number)
    const firstDayIndex = new Date(y, m - 1, 1).getDay()
    const daysInMonth = new Date(y, m, 0).getDate()
    const cells = []

    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ type: 'empty', key: `empty-${i}` })
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${month}-${String(day).padStart(2, '0')}`
      const info = datesMap[dateStr] || { booked_slots: [], is_fully_booked: false, my_bookings: [] }
      const isPast = dateStr < todayStr
      const isBooked = Boolean(info.is_fully_booked)
      const isPartial = !isBooked && Array.isArray(info.booked_slots) && info.booked_slots.length > 0
      const myPendingBookings = isAuthenticated
        ? (info.my_bookings || []).filter((b) => b.status === 'pending')
        : []
      const myPending = myPendingBookings.length > 0
      const myApprovedBookings = isAuthenticated
        ? (info.my_bookings || []).filter((b) => b.status === 'approved')
        : []
      const myApproved = myApprovedBookings.length > 0

      cells.push({
        type: 'day',
        key: dateStr,
        day,
        dateStr,
        isPast,
        isBooked,
        isPartial,
        bookedSlots: info.booked_slots || [],
        myPending,
        myPendingBookings,
        myApproved,
        myApprovedBookings,
        isAvailable: !isPast && !isBooked
      })
    }

    return cells
  }, [month, datesMap, todayStr, isAuthenticated])

  const handleDateClick = (cell) => {
    if (!cell || cell.type !== 'day') return
    if (cell.isPast) {
      toast.error('Past dates cannot be booked.')
      return
    }
    if (cell.isBooked) {
      toast.error('This date is already booked and locked.')
      return
    }

    if (!isAuthenticated) {
      toast.error('Please login first to book a Wadi slot.')
      router.push('/login?redirect=/book-wadi')
      return
    }

    setSelectedDates((prev) => {
      if (prev.includes(cell.dateStr)) {
        return prev.filter((d) => d !== cell.dateStr)
      }
      if (prev.length >= 7) {
        toast.warning('You can select up to 7 dates at once.')
        return prev
      }
      return [...prev, cell.dateStr].sort()
    })
  }

  const openBookingModal = () => {
    if (selectedDates.length === 0) {
      toast.error('Please select at least one date on the calendar.')
      return
    }
    if (!isAuthenticated) {
      toast.error('Please login first to book a Wadi slot.')
      router.push('/login?redirect=/book-wadi')
      return
    }

    const initialSlots = {}
    selectedDates.forEach((d) => {
      const taken = datesMap[d]?.booked_slots || []
      if (taken.includes('Morning') && !taken.includes('Evening')) {
        initialSlots[d] = 'Evening'
      } else if (taken.includes('Evening') && !taken.includes('Morning')) {
        initialSlots[d] = 'Morning'
      } else {
        initialSlots[d] = 'Full Day'
      }
    })
    setDateSlots(initialSlots)

    setFormErrors({})
    setBookingForm({
      user_name: user?.name || user?.full_name || '',
      user_mobile: user?.mobile_number || user?.number || '',
      user_email: user?.email || '',
      slot: 'Full Day',
      event_type: 'Wedding',
      guests_count: '',
      notes: '',
      agreed: false
    })
    setIsModalOpen(true)
  }

  const handleSubmitBooking = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      toast.error('Please login first to book a Wadi slot.')
      router.push('/login?redirect=/book-wadi')
      return
    }

    const errors = {}
    if (!bookingForm.user_name.trim()) errors.user_name = 'Applicant name is required.'
    const cleanMobile = bookingForm.user_mobile.replace(/\s+/g, '').trim()
    if (!cleanMobile || !/^\+?\d{10,15}$/.test(cleanMobile)) {
      errors.user_mobile = 'Please enter a valid 10-digit mobile number.'
    }
    if (selectedDates.length === 0) {
      errors.slot = 'Please select at least one date.'
    }
    if (!bookingForm.event_type) errors.event_type = 'Please select an occasion.'
    if (!bookingForm.agreed) errors.agreed = 'Please accept the booking rules & instructions.'

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setSubmitting(true)
    setFormErrors({})
    try {
      const basePayload = {
        place_id: selectedPlace?.id || selectedPlaceId,
        event_type: bookingForm.event_type,
        guests_count: bookingForm.guests_count ? Number(bookingForm.guests_count) : 0,
        notes: bookingForm.notes.trim(),
        user_name: bookingForm.user_name.trim(),
        user_mobile: cleanMobile,
        user_email: bookingForm.user_email.trim()
      }

      const bookingItems = selectedDates.map((d) => ({
        date: d,
        slot: dateSlots[d] || 'Full Day'
      }))

      // Send booking_items in a single request (supported by updated backend)
      const res = await memberApi.post(BOOKING_ENDPOINTS.CREATE, {
        ...basePayload,
        booking_date: bookingItems[0].date,
        booking_items: bookingItems,
        slot: bookingItems[0].slot
      })

      const createdData = res.data?.data
      const createdList = Array.isArray(createdData)
        ? [...createdData]
        : createdData && typeof createdData === 'object'
          ? [createdData]
          : []
      let successMsg = res.data?.message || 'Booking request sent to Admin for approval!'

      // Compatibility fallback: if remote API (e.g. Render) hasn't deployed multi-date
      // booking_items support yet, it saves only the first date. Submit remaining dates sequentially.
      if (bookingItems.length > 1 && createdList.length < bookingItems.length) {
        const createdDates = new Set(createdList.map((b) => b?.booking_date).filter(Boolean))
        if (createdDates.size === 0 && createdList.length > 0) {
          createdDates.add(bookingItems[0].date)
        }
        const remaining = bookingItems.filter((item) => !createdDates.has(item.date))
        const failed = []

        for (const item of remaining) {
          try {
            const extraRes = await memberApi.post(
              BOOKING_ENDPOINTS.CREATE,
              {
                ...basePayload,
                booking_date: item.date,
                slot: item.slot
              },
              { skipErrorToast: true }
            )
            const extra = extraRes.data?.data
            if (Array.isArray(extra)) createdList.push(...extra)
            else if (extra && typeof extra === 'object') createdList.push(extra)
          } catch (extraErr) {
            failed.push({
              date: item.date,
              message: extraErr.response?.data?.message || extraErr.message || 'Failed'
            })
          }
        }

        const codes = createdList.map((b) => b?.booking_code).filter(Boolean).join(', ')
        if (failed.length > 0) {
          toast.warning(
            `Submitted ${createdList.length}/${bookingItems.length} dates${codes ? ` (${codes})` : ''}. Could not book: ${failed.map((f) => `${formatReadableDate(f.date)} (${f.message})`).join(', ')}`
          )
          successMsg = ''
        } else {
          successMsg = `Booking request submitted for ${createdList.length} days${codes ? ` (${codes})` : ''}! Waiting for admin approval.`
        }
      }

      if (successMsg) toast.success(successMsg)
      setIsModalOpen(false)
      setSelectedDates([])
      setDateSlots({})
      await Promise.all([fetchAvailability(selectedPlace?.id || selectedPlaceId, month), fetchMyBookings()])
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Unable to submit booking request.'
      if (!err.isToastShown) toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelBooking = async (booking) => {
    if (!await confirm(`Cancel booking request ${booking.booking_code} for ${booking.place_name} on ${formatReadableDate(booking.booking_date)}?`)) {
      return
    }
    try {
      await memberApi.patch(BOOKING_ENDPOINTS.CANCEL(booking.id))
      toast.success('Booking request cancelled')
      await Promise.all([fetchMyBookings(), fetchAvailability(selectedPlace?.id, month)])
    } catch (_) {}
  }

  const switchTab = (nextTab) => {
    if (nextTab === 'my-bookings' && !isAuthenticated) {
      toast.error('Please login to view your bookings.')
      router.push('/login?redirect=/book-wadi?tab=my-bookings')
      return
    }
    setActiveTab(nextTab)
    if (nextTab === 'my-bookings') {
      router.replace(`${pathname}?tab=my-bookings`)
    } else {
      router.replace(pathname)
    }
  }

  const pendingCount = myBookings.filter((b) => b.status === 'pending').length

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-14">
      {/* Hero Banner matching Party Plot Booking */}
      <section className="bg-[#000046] text-white py-10 sm:py-12 px-4 sm:px-8 lg:px-10">
        <div className="w-full text-center">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white !font-sans">
            Party Plot Booking
          </h1>
          <p className="text-xs sm:text-sm text-white/80 mt-2 max-w-2xl mx-auto">
            Online place/garden Booking facility is an easy and convenient way to book the place/garden.
          </p>
        </div>
      </section>

      <div className="w-full px-4 sm:px-8 lg:px-10 -mt-5 relative z-10 space-y-5">
        {/* Login Required Notice if User is Not Logged In */}
        {!isAuthenticated && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-amber-900">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <p className="text-xs sm:text-sm font-medium">
                Only logged-in members can submit a Wadi booking request. Please log in to select a date and book.
              </p>
            </div>
            <Link
              href="/login?redirect=/book-wadi"
              className="inline-flex items-center justify-center rounded-full bg-[#000046] hover:bg-[#0d0d66] text-white px-5 py-2 text-xs font-semibold shrink-0 transition-colors"
            >
              Login to Book
            </Link>
          </div>
        )}

        {/* Top Bar: Place Selector / Mode Tabs */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <label
              htmlFor="wadi-place-select"
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 shrink-0"
            >
              <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
              <span>Select Place:</span>
            </label>
            <select
              id="wadi-place-select"
              value={selectedPlaceId}
              onChange={(e) => {
                setSelectedPlaceId(e.target.value)
                setSelectedDates([])
              }}
              className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#000046] focus:ring-2 focus:ring-[#000046]/15"
            >
              {places.length === 0 ? (
                <option value="">Loading places...</option>
              ) : (
                places.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start md:self-auto">
            <button
              type="button"
              onClick={() => switchTab('calendar')}
              className={`px-4 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-[#000046] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Book Slot
            </button>
            <button
              type="button"
              onClick={() => switchTab('my-bookings')}
              className={`px-4 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'my-bookings'
                  ? 'bg-[#000046] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>My Bookings</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#eaa68b] text-white text-[10px] font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* CALENDAR VIEW */}
        {activeTab === 'calendar' && (
          <>
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 sm:p-6">
              {/* Month Header */}
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900 !font-sans">
                  {formatMonthTitle(month)}
                  {selectedPlace ? (
                    <span className="text-xs sm:text-sm font-semibold text-slate-500 ml-2">
                      — {selectedPlace.name}
                    </span>
                  ) : null}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMonth((prev) => shiftMonthStr(prev, -1))}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonth(getInitialMonthStr())}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonth((prev) => shiftMonthStr(prev, 1))}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Legend Bar (Top) */}
              <div className="mb-5 px-4 py-2.5 rounded-lg bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  <span>Slot Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#000046] inline-block" />
                  <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                  <span>Pending (Your Request)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  <span>Your Booking</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
                  <span>Slot Not Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
                  <span>Not Available</span>
                </div>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-2 sm:gap-3 mb-2">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="text-center text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 py-1"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              {loadingAvailability ? (
                <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-[#000046]" />
                  <span>Loading calendar availability...</span>
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-2 sm:gap-3">
                  {calendarCells.map((cell, cellIdx) => {
                    if (cell.type === 'empty') {
                      return (
                        <div
                          key={cell.key}
                          className="h-20 sm:h-24 lg:h-28 rounded-lg bg-[#eef2ff]/60 border border-slate-100"
                        />
                      )
                    }

                    const isSelected = selectedDates.includes(cell.dateStr)

                    const baseClass =
                      'w-full h-20 sm:h-24 lg:h-28 rounded-lg border p-2.5 sm:p-3.5 flex flex-col justify-between text-left transition-all relative'

                    let stateClass = 'bg-white border-slate-200 hover:border-[#000046] hover:shadow-sm cursor-pointer'
                    let dotClass = 'bg-emerald-500'
                    let statusTitle = 'Slot Available - Click to select'

                    if (cell.isPast) {
                      stateClass = 'bg-slate-100/80 border-slate-200/80 text-slate-400 cursor-not-allowed'
                      dotClass = 'bg-slate-400'
                      statusTitle = 'Not Available (Past date)'
                    } else if (cell.isBooked && cell.myApproved) {
                      stateClass = 'bg-emerald-50 border-emerald-300 text-emerald-900 cursor-not-allowed'
                      dotClass = 'bg-emerald-600'
                      statusTitle = `Your Approved Booking: ${cell.myApprovedBookings.map((b) => formatSlotLabel(b.slot)).join(', ')}`
                    } else if (cell.isBooked) {
                      stateClass = 'bg-rose-50/80 border-rose-200 text-rose-700 cursor-not-allowed'
                      dotClass = 'bg-rose-500'
                      statusTitle = 'Slot Not Available (Approved Booking)'
                    } else if (isSelected) {
                      stateClass = 'bg-[#000046]/10 border-[#000046] ring-2 ring-[#000046]/25 text-[#000046] shadow-sm cursor-pointer'
                      dotClass = 'bg-[#000046]'
                      statusTitle = 'Selected — click again to unselect'
                    } else if (cell.myApproved) {
                      stateClass = 'bg-emerald-50/80 border-emerald-300 text-emerald-900 hover:border-[#000046] cursor-pointer'
                      dotClass = 'bg-emerald-600'
                      statusTitle = `Your Booking: ${cell.myApprovedBookings.map((b) => formatSlotLabel(b.slot)).join(', ')} | Other slot available`
                    } else if (cell.myPending) {
                      stateClass = 'bg-amber-50/80 border-amber-300 text-amber-900 hover:border-[#000046] cursor-pointer'
                      dotClass = 'bg-amber-500'
                      statusTitle = `Pending: ${cell.myPendingBookings.map((b) => formatSlotLabel(b.slot)).join(', ')}`
                    } else if (cell.isPartial) {
                      stateClass = 'bg-sky-50/50 border-sky-200 text-slate-800 hover:border-[#000046] cursor-pointer'
                      dotClass = 'bg-emerald-500'
                      statusTitle = `Booked: ${cell.bookedSlots.map(formatSlotLabel).join(', ')} | Other slot available`
                    }

                    const ownBookedNotes = isAuthenticated ? (cell.myApprovedBookings || []) : []
                    const ownNotesWithRemarks = ownBookedNotes.filter(
                      (b) => Boolean(b.admin_remarks && String(b.admin_remarks).trim())
                    )
                    const showOwnNoteTooltip = ownNotesWithRemarks.length > 0
                    if (showOwnNoteTooltip) {
                      statusTitle = ownNotesWithRemarks
                        .map((b) => `Admin Note: ${b.admin_remarks}`)
                        .join(' | ')
                    }

                    const colIndex = cellIdx % 7
                    const tooltipAlignClass =
                      colIndex === 0
                        ? 'left-0'
                        : colIndex === 6
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2'

                    const isHovered = showOwnNoteTooltip && hoveredDate === cell.dateStr

                    return (
                      <div
                        key={cell.key}
                        className="relative"
                        onMouseEnter={() => {
                          if (showOwnNoteTooltip) setHoveredDate(cell.dateStr)
                        }}
                        onMouseLeave={() => {
                          if (hoveredDate === cell.dateStr) setHoveredDate('')
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleDateClick(cell)}
                          title={statusTitle}
                          className={`${baseClass} ${stateClass}`}
                        >
                          <div className="flex items-start justify-between w-full">
                            <span className="text-xs sm:text-sm font-semibold">
                              {cell.day}
                            </span>
                            {isSelected ? (
                              <CheckCircle2 className="w-4 h-4 text-[#000046] shrink-0" />
                            ) : (
                              <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                            )}
                          </div>

                          <div className="flex flex-col gap-0.5 w-full min-w-0">
                            {isSelected && (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-[#000046] text-white text-[9px] sm:text-[10px] font-bold truncate w-fit">
                                Selected
                              </span>
                            )}
                            {cell.isBooked && !cell.myApproved && (
                              <span className="text-[9px] sm:text-[10px] font-semibold text-rose-600 truncate">
                                Booked
                              </span>
                            )}
                            {cell.isPartial && !cell.myApproved && (
                              <span className="hidden sm:inline text-[10px] font-semibold text-sky-700 truncate">
                                {cell.bookedSlots.map(formatSlotShort).join(', ')} Taken
                              </span>
                            )}
                            {!cell.isBooked && !cell.isPast && cell.myPending && (
                              cell.myPendingBookings.map((b) => (
                                <span
                                  key={b.id}
                                  className="inline-block px-1.5 py-0.5 rounded bg-amber-100 border border-amber-200 text-amber-800 text-[9px] sm:text-[10px] font-semibold truncate max-w-full"
                                >
                                  Pending<span className="hidden sm:inline"> • {formatSlotShort(b.slot)}</span>
                                </span>
                              ))
                            )}
                            {cell.myApproved && (
                              cell.myApprovedBookings.map((b) => (
                                <span
                                  key={b.id}
                                  className="inline-block px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-200 text-emerald-800 text-[9px] sm:text-[10px] font-semibold truncate max-w-full"
                                >
                                  Booked<span className="hidden sm:inline"> • {formatSlotShort(b.slot)}</span>
                                </span>
                              ))
                            )}
                          </div>
                        </button>

                        {/* Hover Admin Note Popover — ONLY visible for the logged-in user's own booked slots */}
                        {isHovered && (
                          <div
                            className={`pointer-events-none absolute bottom-full ${tooltipAlignClass} mb-2 z-50 w-60 sm:w-64 rounded-xl bg-slate-900 text-white p-3 shadow-2xl border border-slate-700 text-left animate-fade-in`}
                          >
                            <div className="space-y-2">
                              {ownNotesWithRemarks.map((b) => (
                                <div key={b.id} className="text-xs space-y-0.5 border-t border-white/10 pt-1.5 first:border-t-0 first:pt-0">
                                  <p className="font-semibold text-[#eaa68b]">
                                    {b.booking_code ? `${b.booking_code} • ` : ''}{b.slot}
                                  </p>
                                  <p className="text-xs text-slate-100 leading-snug break-words">
                                    <span className="font-semibold text-emerald-300">Admin Note:</span>{' '}
                                    {b.admin_remarks}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Hint */}
              <div className="mt-5 pt-3 border-t border-slate-100">
                <p className="text-center text-[11px] sm:text-xs text-slate-500">
                  Tip: Click one or more green dates on the calendar to book single or multiple days together (max 7 dates).
                </p>
              </div>
            </div>

            {/* Sticky Bottom Bar for Selected Dates */}
            {selectedDates.length > 0 && (
              <div className="sticky bottom-4 z-30 bg-white border border-[#000046]/25 rounded-2xl shadow-[0_12px_36px_rgba(0,0,70,0.16)] p-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-slide-up">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-xs font-bold text-[#000046] shrink-0">
                    {selectedDates.length} Date{selectedDates.length > 1 ? 's' : ''} Selected:
                  </span>
                  {selectedDates.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#000046]/10 text-[#000046] text-xs font-semibold"
                    >
                      <span>{formatReadableDate(d)}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedDates((prev) => prev.filter((x) => x !== d))}
                        className="hover:text-rose-600 cursor-pointer"
                        title="Remove date"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setSelectedDates([])}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={openBookingModal}
                    className="px-5 py-2 rounded-xl bg-[#000046] hover:bg-[#0c0c66] text-white text-xs font-bold shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    Book {selectedDates.length} Date{selectedDates.length > 1 ? 's' : ''} →
                  </button>
                </div>
              </div>
            )}

            {/* Booking Instructions Card */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setInstructionsExpanded((prev) => !prev)}
                className="w-full px-5 py-4 flex items-center justify-between text-left border-b border-slate-100 hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-bold text-slate-900">
                    Booking Instructions
                  </span>
                  <Info className="w-4 h-4 text-slate-500" />
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    instructionsExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {instructionsExpanded && (
                <div className="p-5 sm:p-6 text-xs sm:text-[13px] text-slate-700 leading-relaxed space-y-4">
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1 !font-sans">અગત્યની સૂચના:</h3>
                    <p>
                      (૧) વાડી બુકીંગ જે નામથી કરવામાં આવશે તે નામનો રીફંડનો ચેક આપવામાં આવશે. (૨) ફ્રી પાર્કિંગ વ્યવસ્થા: મોટરગાડી અને સ્કુટર/બાઈકની ફ્રી પાર્કિંગની વ્યવસ્થા ઓપન પ્લોટમાં રાખવામાં આવી છે. (૩) ઓરકેસ્ટ્રા રાત્રે ૧૦.૦૦ વાગ્યા સુધી ચાલુ રખાશે. ત્યારબાદ સ્પીકરો બંધ કરવા પડશે. (૪) ભોજન બનાવવા ઘરેલુ ગેસ સિલિન્ડરનો વપરાશ કરવાની મનાઈ છે.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 mb-1 !font-sans">વપરાશ માટેની શરતો અને નિયમો ::</h3>
                    <p className="font-semibold text-slate-800 mt-2">(A) વાડી નિયમો</p>
                    <ul className="list-disc pl-5 space-y-1 mt-1">
                      <li>વાડીના બુકીંગ વખતે ફોર્મ પૂરેપૂરું ભરેલું હોવું જરૂરી છે, અધૂરું ફોર્મ સ્વીકારવામાં આવશે નહિ.</li>
                      <li>લગ્ન, ધાર્મિક, સાંસ્કૃતિક તથા અન્ય ઉત્સવો, સભા સમારંભો, સંગીત અને અલ્પાહાર વિગેરે માટે સમાજે ફાળવેલી મિલ્કત ખુલ્લી જમીનનો ઉપયોગ કરી શકશે.</li>
                      <li>કાર્યક્રમ અંગે જે જરૂરી હોય તેવા સરકારી કોર્પોરેશનના અગર અન્ય પરવાના જે કાયદેસર મેળવવાના હોય તે અરજી કરનારે રજૂ કરવા પડશે.</li>
                      <li>વપરાશનો સમય ચાલુ દિવસના સવારના ૮ થી રાત્રીના ૧૨ કલાક સુધીનો રહેશે ત્યાર પછીના વધારાના સમયનો દોઢો ચાર્જ ગણવામાં આવશે.</li>
                      <li>જાહેર સલામતી લક્ષમાં લઇ આ વાડીમાં તેમજ વાડીના દરવાજાની આજુબાજુ દારૂખાનું/ફટાકડા ફોડવાની સખત મનાઈ છે.</li>
                      <li>વપરાશ દરમ્યાન સરકારી પ્રતિબંધિત વસ્તુઓનો ઉપયોગ કરવો નહિ તેમજ શાકાહારી ભોજન સિવાયની સામગ્રીનો ઉપયોગ કરી શકાશે નહિ.</li>
                      <li>વાડીના દરવાજા પાસે તેમજ ઓફિસ આગળ વાહનો પાર્ક કરવાની મનાઈ છે.</li>
                    </ul>

                    <p className="font-semibold text-slate-800 mt-3">(B) લાઇટ ડેકોરેશન</p>
                    <p className="mt-1">
                      મિલ્કતની નિયત થયેલી જગ્યામાં લાઈટ ઉપરાંત ડેકોરેશન સમાજે નક્કી કર્યા મુજબ જ સમાજે નક્કી કરેલા કોન્ટ્રાકટર પાસે અને સમાજે ઠરાવેલા દરે કરવાના રહેશે.
                    </p>

                    <p className="font-semibold text-slate-800 mt-3">(C) ડિપોઝીટ અને અન્ય</p>
                    <p className="mt-1">
                      નિભાવ ખર્ચ ઉપરાંત નીચેના ચાર્જીસ વપરાશ માટે રાખનાર પાસેથી લેવામાં આવશે. ઈલેક્ટ્રીક વપરાશ અને ઈલેક્ટ્રીક ઈન્સ્ટોલેશન ઘસારા ચાર્જ લેવામાં આવશે. વાડી રોકાણ કરનારે વાડીનો કબજો મોડામાં મોડો રાત્રે ૧૨.૦૦ કલાકે આપી દેવાનો રહેશે.
                    </p>

                    <p className="font-semibold text-slate-800 mt-3">(D) હિસાબ &amp; (E) વરઘોડા બાબત</p>
                    <p className="mt-1">
                      વાડીના ફાઇનલ બીલ માટે પ્રસંગ પત્યા પછી ૧૦ દિવસ પછી સાંજે ૩ થી પમાં આવવું વાડી ડીપોઝીટની ઓરીજનલ રસીદ લઈને આવવું. વરરાજાની ઘોડી, બગી, મોટર કે અન્ય વાહનને વાડીના દરવાજાની અંદર પ્રવેશ મળશે નહિ.
                    </p>

                    <p className="font-semibold text-slate-800 mt-3">(F) અન્ય શરતો &amp; ખાસ નોંધ</p>
                    <p className="mt-1">
                      સમાજના બનાવેલ ઉપરોક્ત નિયમોનો ભંગ કરનાર વ્યક્તિને સમાજ તરફથી મળતી તમામ સેવા સુવિધાનો લાભ મળશે નહિ. બુકીંગ તારીખના ત્રણ દિવસ અગાઉ યુવક મંડળની ઓફિસમાં જઈ વાસણ અને કામવાળી બહેનની વ્યવસ્થા બાબત નોંધ કરાવવી.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* MY BOOKINGS VIEW */}
        {activeTab === 'my-bookings' && (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 !font-sans">My Wadi Bookings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track your booking requests and admin approval status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => switchTab('calendar')}
                className="inline-flex items-center justify-center rounded-full bg-[#000046] hover:bg-[#0c0c66] text-white px-5 py-2 text-xs font-semibold cursor-pointer self-start sm:self-auto"
              >
                + New Booking Request
              </button>
            </div>

            {loadingMyBookings ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#000046]" />
                <span>Loading your bookings...</span>
              </div>
            ) : myBookings.length === 0 ? (
              <div className="py-14 text-center border border-dashed border-slate-200 rounded-xl">
                <CalendarIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">No booking requests yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Select a place and green available date on the calendar to request a booking.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myBookings.map((item) => {
                  const statusMeta = STATUS_STYLES[item.status] || STATUS_STYLES.pending
                  const StatusIcon = statusMeta.icon
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-300 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#000046] bg-slate-100 px-2 py-0.5 rounded">
                            {item.booking_code}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {item.place_name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badge}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{statusMeta.label}</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <span className="font-semibold">Date:</span> {formatReadableDate(item.booking_date)} &bull;{' '}
                          <span className="font-semibold">Slot:</span>{' '}
                          <span className="font-semibold text-[#000046]">{formatSlotLabel(item.slot)}</span> &bull;{' '}
                          <span className="font-semibold">Occasion:</span> {item.event_type}
                        </p>
                        {item.createdAt ? (
                          <p className="text-[11px] text-slate-400">
                            Requested on: {formatDateTime(item.createdAt)}
                          </p>
                        ) : null}
                        {item.admin_remarks ? (
                          <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100 mt-1">
                            <span className="font-semibold text-slate-700">Admin Note:</span> {item.admin_remarks}
                          </p>
                        ) : null}
                      </div>

                      {item.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(item)}
                          className="px-3.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer self-start sm:self-center shrink-0"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOOKING REQUEST MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
            <div className="bg-[#000046] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white !font-sans">Book Wadi Slot</h3>
                <p className="text-xs text-white/80 mt-0.5">
                  {selectedPlace?.name} &bull; {selectedDates.length} Date{selectedDates.length > 1 ? 's' : ''} Selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking} noValidate className="p-5 sm:p-6 space-y-3.5 max-h-[80vh] overflow-y-auto">
              {/* Per-Date Slot Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    Select Slot for Each Date <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {selectedDates.length} date{selectedDates.length > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="space-y-2">
                  {selectedDates.map((d) => {
                    const takenSlots = datesMap[d]?.booked_slots || []
                    const chosen = dateSlots[d] || 'Full Day'
                    return (
                      <div
                        key={d}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CalendarIcon className="w-3.5 h-3.5 text-[#000046] shrink-0" />
                          <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                            {formatReadableDate(d)}
                          </span>
                          {takenSlots.length > 0 && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 truncate">
                              {takenSlots.join(', ')} booked
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {SLOT_OPTIONS.map((opt) => {
                            const conflict =
                              takenSlots.includes('Full Day') ||
                              takenSlots.includes(opt.value) ||
                              (opt.value === 'Full Day' && takenSlots.length > 0)
                            const active = chosen === opt.value
                            const shortLabel = opt.short || opt.value
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={conflict}
                                onClick={() => setDateSlots((prev) => ({ ...prev, [d]: opt.value }))}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                                  conflict
                                    ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed line-through'
                                    : active
                                      ? 'bg-[#000046] text-white border-[#000046] shadow-xs cursor-pointer'
                                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#000046] cursor-pointer'
                                }`}
                                title={conflict ? `${opt.value} already booked` : opt.label}
                              >
                                {shortLabel}
                              </button>
                            )
                          })}
                          {selectedDates.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedDates((prev) => prev.filter((x) => x !== d))
                                setDateSlots((prev) => {
                                  const next = { ...prev }
                                  delete next[d]
                                  return next
                                })
                              }}
                              className="ml-1 p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Remove date"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {formErrors.slot && (
                  <p className="text-xs text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formErrors.slot}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Applicant Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bookingForm.user_name}
                    onChange={(e) => {
                      setBookingForm((prev) => ({ ...prev, user_name: e.target.value }))
                      setFormErrors((prev) => ({ ...prev, user_name: '' }))
                    }}
                    placeholder="Enter full name"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#000046]"
                  />
                  {formErrors.user_name && (
                    <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formErrors.user_name}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={bookingForm.user_mobile}
                    onChange={(e) => {
                      setBookingForm((prev) => ({ ...prev, user_mobile: e.target.value }))
                      setFormErrors((prev) => ({ ...prev, user_mobile: '' }))
                    }}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#000046]"
                  />
                  {formErrors.user_mobile && (
                    <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formErrors.user_mobile}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Event / Occasion <span className="text-rose-500">*</span>
                </label>
                <select
                  value={bookingForm.event_type}
                  onChange={(e) => {
                    setBookingForm((prev) => ({ ...prev, event_type: e.target.value }))
                    setFormErrors((prev) => ({ ...prev, event_type: '' }))
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#000046] bg-white"
                >
                  {EVENT_TYPES.map((evt) => (
                    <option key={evt} value={evt}>
                      {evt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected Guests
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={bookingForm.guests_count}
                    onChange={(e) => setBookingForm((prev) => ({ ...prev, guests_count: e.target.value }))}
                    placeholder="e.g. 300"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#000046]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={bookingForm.user_email}
                    onChange={(e) => setBookingForm((prev) => ({ ...prev, user_email: e.target.value }))}
                    placeholder="Enter email"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#000046]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Notes
                </label>
                <textarea
                  rows={2}
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Any special requirements or remarks..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#000046] resize-none"
                />
              </div>

              <div>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookingForm.agreed}
                    onChange={(e) => {
                      setBookingForm((prev) => ({ ...prev, agreed: e.target.checked }))
                      setFormErrors((prev) => ({ ...prev, agreed: '' }))
                    }}
                    className="mt-0.5 rounded border-slate-300 text-[#000046] focus:ring-[#000046]"
                  />
                  <span>
                    I have read and agree to all Trust Booking Instructions, rules &amp; regulations.
                  </span>
                </label>
                {formErrors.agreed && (
                  <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formErrors.agreed}</span>
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#000046] hover:bg-[#0c0c66] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : selectedDates.length > 1
                        ? `Submit ${selectedDates.length} Dates Booking Request`
                        : 'Submit Booking Request'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
