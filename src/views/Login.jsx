'use client'

import React, { useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  Mail,
  Lock,
  User,
  Phone,
  AlertCircle,
  ShieldCheck,
  Clock
} from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import { toast } from '../lib/toast'
import api, { assetUrl } from '../lib/api'
import { logoImg } from '../assets/kshatriya'
import { isAdminUser } from '../components/ProtectedRoute'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MOBILE_REGEX = /^\+?\d{10,15}$/

function FieldError({ message }) {
  if (!message) return null
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600 animate-fade-in">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  )
}

function InputField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  disabled,
  autoComplete,
  icon: Icon,
  error,
  inputMode
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-[13px] font-semibold text-slate-700 mb-1.5"
      >
        {label} <span className="text-rose-500">*</span>
      </label>
      <div
        className={`relative flex items-center rounded-xl border transition-all duration-200 ${error
          ? 'border-rose-400 bg-rose-50/40 focus-within:border-rose-500 focus-within:ring-4 focus-within:ring-rose-500/10'
          : 'border-slate-200 bg-white hover:border-slate-300 focus-within:border-[#363F4B] focus-within:ring-4 focus-within:ring-slate-900/5'
          }`}
      >
        {Icon && (
          <Icon
            className={`w-4 h-4 absolute left-3.5 pointer-events-none shrink-0 transition-colors ${error ? 'text-rose-400' : 'text-slate-400'
              }`}
          />
        )}
        <input
          id={name}
          name={name}
          type={type}
          inputMode={inputMode}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          className={`w-full bg-transparent py-2 pr-3 text-sm text-slate-800 placeholder-slate-400 outline-none disabled:opacity-60 ${Icon ? 'pl-9' : 'pl-3'
            }`}
        />
      </div>
      <FieldError message={error} />
    </div>
  )
}

function PasswordField({
  label,
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  show,
  onToggleShow,
  disabled,
  autoComplete,
  error
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-[13px] font-semibold text-slate-700 mb-1.5"
      >
        {label} <span className="text-rose-500">*</span>
      </label>
      <div
        className={`relative flex items-center rounded-xl border transition-all duration-200 ${error
          ? 'border-rose-400 bg-rose-50/40 focus-within:border-rose-500 focus-within:ring-4 focus-within:ring-rose-500/10'
          : 'border-slate-200 bg-white hover:border-slate-300 focus-within:border-[#363F4B] focus-within:ring-4 focus-within:ring-slate-900/5'
          }`}
      >
        <Lock
          className={`w-4 h-4 absolute left-3.5 pointer-events-none shrink-0 transition-colors ${error ? 'text-rose-400' : 'text-slate-400'
            }`}
        />
        <input
          id={name}
          name={name}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          className="w-full bg-transparent pl-9 pr-9 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none disabled:opacity-60"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-2.5 text-slate-400 hover:text-slate-700 transition-colors p-1.5 rounded-lg cursor-pointer"
          tabIndex={-1}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <FieldError message={error} />
    </div>
  )
}

export default function Login({ initialMode = 'login', adminOnly = false }) {
  const { login, register, forgotPassword, logout, token, user } = useContext(AuthContext)
  const router = useRouter()
  const pathname = usePathname() || ''
  const searchParams = useSearchParams()

  const [mode, setMode] = useState(initialMode === 'register' && !adminOnly ? 'register' : 'login')
  const [webTheme, setWebTheme] = useState({
    webLogo: '',
    name: 'Shri Surat Kshatriya Samaj Trust'
  })

  // Login form state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)

  // Register form state
  const [fullName, setFullName] = useState('')
  const [registerEmail, setRegisterEmail] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showRegisterPassword, setShowRegisterPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Forgot password form state
  const [resetEmail, setResetEmail] = useState('')
  const [resetMobile, setResetMobile] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [resetConfirmPassword, setResetConfirmPassword] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false)

  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [pendingApprovalInfo, setPendingApprovalInfo] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (adminOnly) {
      setMode('login')
      return
    }
    if (pathname === '/register') {
      setMode('register')
    } else if (pathname === '/login' && mode === 'register' && initialMode !== 'register') {
      setMode('login')
    }
  }, [pathname, initialMode, adminOnly])

  useEffect(() => {
    if (token && user) {
      const redirectParam = searchParams.get('redirect')
      if (isAdminUser(user)) {
        router.replace(redirectParam && redirectParam.startsWith('/admin') ? redirectParam : '/admin/dashboard')
      } else if (!adminOnly) {
        router.replace(redirectParam || '/')
      }
    }
  }, [token, user, router, searchParams, adminOnly])

  useEffect(() => {
    const loadWebTheme = async () => {
      const cachedLogo = localStorage.getItem('web_webLogo') || localStorage.getItem('web_logo') || ''
      const cachedName = localStorage.getItem('web_name') || 'Shri Surat Kshatriya Samaj Trust'
      setWebTheme({ webLogo: cachedLogo, name: cachedName })

      try {
        const res = await api.get('/get_app_theme', { silent: true })
        const data = res.data?.data || res.data || {}
        const serverLogo = data.webLogo || ''
        const serverName = data.name || cachedName

        if (serverLogo) {
          localStorage.setItem('web_webLogo', serverLogo)
        } else {
          localStorage.removeItem('web_webLogo')
          localStorage.removeItem('web_logo')
        }
        if (serverName) localStorage.setItem('web_name', serverName)

        setWebTheme({
          webLogo: serverLogo,
          name: serverName
        })
      } catch (_) { }
    }

    loadWebTheme()
  }, [])

  const clearFieldError = (field) => {
    setServerError('')
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const switchMode = (nextMode) => {
    setServerError('')
    setFieldErrors({})
    setMode(nextMode)
    if (adminOnly) return
    if (nextMode === 'login' && pathname !== '/login') {
      router.replace('/login')
    } else if (nextMode === 'register' && pathname !== '/register') {
      router.replace('/register')
    }
  }

  const handlePostAuthRedirect = (authUser) => {
    const redirectParam = searchParams.get('redirect')
    if (isAdminUser(authUser)) {
      router.replace(redirectParam && redirectParam.startsWith('/admin') ? redirectParam : '/admin/dashboard')
    } else {
      router.replace(redirectParam && !redirectParam.startsWith('/admin') ? redirectParam : '/')
    }
  }

  const validateLoginField = (field, overrideValues = {}) => {
    const emailVal = (overrideValues.email ?? loginEmail).trim()
    const passVal = overrideValues.password ?? loginPassword

    if (field === 'loginEmail') {
      if (!emailVal) return 'Email address is required.'
      if (!EMAIL_REGEX.test(emailVal)) return 'Please enter a valid email address.'
    }
    if (field === 'loginPassword') {
      if (!passVal || !passVal.trim()) return 'Password is required.'
    }
    return ''
  }

  const validateRegisterField = (field, overrideValues = {}) => {
    const nameVal = (overrideValues.fullName ?? fullName).trim()
    const emailVal = (overrideValues.email ?? registerEmail).trim()
    const mobileVal = (overrideValues.mobile ?? mobileNumber).replace(/\s+/g, '').trim()
    const passVal = overrideValues.password ?? registerPassword
    const confirmVal = overrideValues.confirmPassword ?? confirmPassword

    if (field === 'fullName') {
      if (!nameVal) return 'Full name is required.'
      if (nameVal.length < 2) return 'Full name must be at least 2 characters.'
    }
    if (field === 'registerEmail') {
      if (!emailVal) return 'Email address is required.'
      if (!EMAIL_REGEX.test(emailVal)) return 'Please enter a valid email address.'
    }
    if (field === 'mobileNumber') {
      if (!mobileVal) return 'Mobile number is required.'
      if (!MOBILE_REGEX.test(mobileVal)) return 'Please enter a valid 10-digit mobile number.'
    }
    if (field === 'registerPassword') {
      if (!passVal) return 'Password is required.'
      if (passVal.length < 6) return 'Password must be at least 6 characters.'
    }
    if (field === 'confirmPassword') {
      if (!confirmVal) return 'Please confirm your password.'
      if (confirmVal !== passVal) return 'Passwords do not match.'
    }
    return ''
  }

  const validateForgotField = (field, overrideValues = {}) => {
    const emailVal = (overrideValues.email ?? resetEmail).trim()
    const mobileVal = (overrideValues.mobile ?? resetMobile).replace(/\s+/g, '').trim()
    const passVal = overrideValues.password ?? resetPassword
    const confirmVal = overrideValues.confirmPassword ?? resetConfirmPassword

    if (field === 'resetEmail') {
      if (!emailVal) return 'Email address is required.'
      if (!EMAIL_REGEX.test(emailVal)) return 'Please enter a valid email address.'
    }
    if (field === 'resetMobile') {
      if (!mobileVal) return 'Registered mobile number is required.'
      if (!MOBILE_REGEX.test(mobileVal)) return 'Please enter a valid 10-digit mobile number.'
    }
    if (field === 'resetPassword') {
      if (!passVal) return 'New password is required.'
      if (passVal.length < 6) return 'Password must be at least 6 characters.'
    }
    if (field === 'resetConfirmPassword') {
      if (!confirmVal) return 'Please confirm your new password.'
      if (confirmVal !== passVal) return 'Passwords do not match.'
    }
    return ''
  }

  const setSingleFieldError = (field, message) => {
    setFieldErrors((prev) => {
      const next = { ...prev }
      if (message) next[field] = message
      else delete next[field]
      return next
    })
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    const errors = {
      loginEmail: validateLoginField('loginEmail'),
      loginPassword: validateLoginField('loginPassword')
    }
    const cleanErrors = Object.fromEntries(Object.entries(errors).filter(([, v]) => Boolean(v)))

    if (Object.keys(cleanErrors).length > 0) {
      setFieldErrors(cleanErrors)
      return
    }

    setFieldErrors({})
    setServerError('')
    setLoading(true)
    try {
      const { user: loggedInUser } = await login(loginEmail.trim(), loginPassword)
      if (adminOnly && !isAdminUser(loggedInUser)) {
        const msg = 'This account does not have Administrator permissions.'
        setServerError(msg)
        toast.error(msg)
        return
      }
      toast.success('Login successful')
      handlePostAuthRedirect(loggedInUser)
    } catch (err) {
      if (err.pendingApproval) {
        setPendingApprovalInfo({
          email: loginEmail.trim(),
          message: err.message || 'Your registration request has been sent. Please wait for admin approval.'
        })
        setMode('pending')
        return
      }
      const msg = err.message || 'Invalid email or password.'
      setServerError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    const errors = {
      fullName: validateRegisterField('fullName'),
      registerEmail: validateRegisterField('registerEmail'),
      mobileNumber: validateRegisterField('mobileNumber'),
      registerPassword: validateRegisterField('registerPassword'),
      confirmPassword: validateRegisterField('confirmPassword')
    }
    const cleanErrors = Object.fromEntries(Object.entries(errors).filter(([, v]) => Boolean(v)))

    if (Object.keys(cleanErrors).length > 0) {
      setFieldErrors(cleanErrors)
      return
    }

    setFieldErrors({})
    setServerError('')
    setLoading(true)
    try {
      const result = await register({
        full_name: fullName.trim(),
        email: registerEmail.trim(),
        mobile_number: mobileNumber.replace(/\s+/g, '').trim(),
        password: registerPassword,
        confirm_password: confirmPassword
      })
      if (result?.pending_approval) {
        setPendingApprovalInfo({
          email: registerEmail.trim(),
          message: result.message || 'Your registration request has been sent. Please wait for admin approval.'
        })
        setFullName('')
        setRegisterEmail('')
        setMobileNumber('')
        setRegisterPassword('')
        setConfirmPassword('')
        setMode('pending')
        toast.success('Registration request sent! Please wait for admin approval.')
        return
      }
      toast.success('Registration successful!')
      handlePostAuthRedirect(result.user)
    } catch (err) {
      const msg = err.message || 'Registration failed. Please try again.'
      setServerError(msg)
      if (msg.toLowerCase().includes('email')) {
        setSingleFieldError('registerEmail', msg)
      }
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    const errors = {
      resetEmail: validateForgotField('resetEmail'),
      resetMobile: validateForgotField('resetMobile'),
      resetPassword: validateForgotField('resetPassword'),
      resetConfirmPassword: validateForgotField('resetConfirmPassword')
    }
    const cleanErrors = Object.fromEntries(Object.entries(errors).filter(([, v]) => Boolean(v)))

    if (Object.keys(cleanErrors).length > 0) {
      setFieldErrors(cleanErrors)
      return
    }

    setFieldErrors({})
    setServerError('')
    setLoading(true)
    try {
      const res = await forgotPassword({
        email: resetEmail.trim(),
        mobile_number: resetMobile.replace(/\s+/g, '').trim(),
        new_password: resetPassword,
        confirm_password: resetConfirmPassword
      })
      toast.success(res.message || 'Password reset successful!')
      setLoginEmail(resetEmail.trim())
      setLoginPassword('')
      setResetEmail('')
      setResetMobile('')
      setResetPassword('')
      setResetConfirmPassword('')
      switchMode('login')
    } catch (err) {
      const msg = err.message || 'Unable to reset password.'
      setServerError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const rawTitleName = (webTheme.name || '').trim()
  const titleName = !rawTitleName || /chovatiya/i.test(rawTitleName)
    ? 'Shri Surat Kshatriya Samaj Trust'
    : rawTitleName
  const logoSrc = webTheme.webLogo ? assetUrl(webTheme.webLogo) : logoImg

  const subtitleText =
    adminOnly
      ? 'Admin Portal Sign In'
      : mode === 'register'
        ? 'Create your account'
        : mode === 'forgot'
          ? 'Reset your password'
          : mode === 'pending'
            ? 'Approval pending'
            : 'Sign in to your account'

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-5 font-sans">
      <div className={`w-full transition-all duration-200 ${mode === 'register' ? 'max-w-[520px]' : 'max-w-[430px]'}`}>
        {/* Simple Back Link */}
        <div className="mb-2.5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>
        </div>

        {/* Clean Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_12px_36px_rgba(15,23,42,0.07)] overflow-hidden animate-slide-up">
          <div className="h-1.5 w-full bg-[#363F4B]" />

          <div className="p-5 sm:p-7">
            {/* Logo & Heading */}
            <div className="flex flex-col items-center text-center mb-4">
              <img
                src={logoSrc}
                alt={titleName}
                className="h-16 sm:h-20 w-auto max-w-[260px] object-contain mb-3"
              />
              {/* <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                {titleName}
              </h1>
              <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
                {subtitleText}
              </p> */}
            </div>

            {/* Non-admin notice when visiting /admin/login */}
            {adminOnly && token && user && !isAdminUser(user) && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex flex-col gap-1.5">
                <span>
                  Currently signed in as <strong>{user.name || user.email}</strong> (Member). Please sign in with an Administrator account to open the Admin Panel.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout()
                    toast.success('Signed out member session')
                  }}
                  className="self-start font-bold text-amber-900 underline hover:text-amber-950 cursor-pointer"
                >
                  Sign out member session
                </button>
              </div>
            )}

            {/* Mode Switcher */}
            {mode !== 'forgot' && mode !== 'pending' && !adminOnly && (
              <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-2 mb-4">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  Register
                </button>
              </div>
            )}

            {/* Login Form */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-3.5">
                <InputField
                  label="Email address"
                  name="loginEmail"
                  type="email"
                  icon={Mail}
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value)
                    clearFieldError('loginEmail')
                  }}
                  onBlur={() => setSingleFieldError('loginEmail', validateLoginField('loginEmail'))}
                  placeholder="Enter your email"
                  disabled={loading}
                  autoComplete="email"
                  error={fieldErrors.loginEmail}
                />

                <PasswordField
                  label="Password"
                  name="loginPassword"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value)
                    clearFieldError('loginPassword')
                  }}
                  onBlur={() => setSingleFieldError('loginPassword', validateLoginField('loginPassword'))}
                  placeholder="Enter Password"
                  show={showLoginPassword}
                  onToggleShow={() => setShowLoginPassword((prev) => !prev)}
                  disabled={loading}
                  autoComplete="current-password"
                  error={fieldErrors.loginPassword}
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setServerError('')
                      setFieldErrors({})
                      setResetEmail(loginEmail)
                      setMode('forgot')
                    }}
                    className="text-xs font-semibold text-[#363F4B] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                {serverError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#363F4B] hover:bg-[#252c35] active:scale-[0.99] text-white py-2.5 px-4 rounded-xl font-semibold text-sm shadow-xs transition-all duration-200 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Logging in...' : 'Log in'}</span>
                </button>

                {!adminOnly && (
                  <p className="text-center text-xs sm:text-[13px] text-slate-500 pt-1">
                    Don&apos;t have an Account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-bold text-[#363F4B] hover:underline cursor-pointer"
                    >
                      Sign up
                    </button>
                  </p>
                )}
              </form>
            )}

            {/* Register Form */}
            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3">
                <InputField
                  label="Full Name"
                  name="fullName"
                  type="text"
                  icon={User}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value)
                    clearFieldError('fullName')
                  }}
                  onBlur={() => setSingleFieldError('fullName', validateRegisterField('fullName'))}
                  placeholder="Enter your full name"
                  disabled={loading}
                  autoComplete="name"
                  error={fieldErrors.fullName}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="Email address"
                    name="registerEmail"
                    type="email"
                    icon={Mail}
                    value={registerEmail}
                    onChange={(e) => {
                      setRegisterEmail(e.target.value)
                      clearFieldError('registerEmail')
                    }}
                    onBlur={() => setSingleFieldError('registerEmail', validateRegisterField('registerEmail'))}
                    placeholder="Enter your email"
                    disabled={loading}
                    autoComplete="email"
                    error={fieldErrors.registerEmail}
                  />

                  <InputField
                    label="Mobile Number"
                    name="mobileNumber"
                    type="tel"
                    inputMode="tel"
                    icon={Phone}
                    value={mobileNumber}
                    onChange={(e) => {
                      setMobileNumber(e.target.value)
                      clearFieldError('mobileNumber')
                    }}
                    onBlur={() => setSingleFieldError('mobileNumber', validateRegisterField('mobileNumber'))}
                    placeholder="Mobile number"
                    disabled={loading}
                    autoComplete="tel"
                    error={fieldErrors.mobileNumber}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <PasswordField
                    label="Password"
                    name="registerPassword"
                    value={registerPassword}
                    onChange={(e) => {
                      const nextVal = e.target.value
                      setRegisterPassword(nextVal)
                      clearFieldError('registerPassword')
                      if (confirmPassword && fieldErrors.confirmPassword) {
                        setSingleFieldError(
                          'confirmPassword',
                          validateRegisterField('confirmPassword', { password: nextVal })
                        )
                      }
                    }}
                    onBlur={() => setSingleFieldError('registerPassword', validateRegisterField('registerPassword'))}
                    placeholder="Enter Password"
                    show={showRegisterPassword}
                    onToggleShow={() => setShowRegisterPassword((prev) => !prev)}
                    disabled={loading}
                    autoComplete="new-password"
                    error={fieldErrors.registerPassword}
                  />

                  <PasswordField
                    label="Confirm Password"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      clearFieldError('confirmPassword')
                    }}
                    onBlur={() => setSingleFieldError('confirmPassword', validateRegisterField('confirmPassword'))}
                    placeholder="Confirm Password"
                    show={showConfirmPassword}
                    onToggleShow={() => setShowConfirmPassword((prev) => !prev)}
                    disabled={loading}
                    autoComplete="new-password"
                    error={fieldErrors.confirmPassword}
                  />
                </div>

                {serverError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#363F4B] hover:bg-[#252c35] active:scale-[0.99] text-white py-2.5 px-4 rounded-xl font-semibold text-sm shadow-xs transition-all duration-200 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Registering...' : 'Register'}</span>
                </button>

                <p className="text-center text-xs sm:text-[13px] text-slate-500 pt-1">
                  Already have an Account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-[#363F4B] hover:underline cursor-pointer"
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}

            {/* Forgot Password Form */}
            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                <InputField
                  label="Email address"
                  name="resetEmail"
                  type="email"
                  icon={Mail}
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value)
                    clearFieldError('resetEmail')
                  }}
                  onBlur={() => setSingleFieldError('resetEmail', validateForgotField('resetEmail'))}
                  placeholder="Enter your email"
                  disabled={loading}
                  autoComplete="email"
                  error={fieldErrors.resetEmail}
                />

                <InputField
                  label="Registered Mobile Number"
                  name="resetMobile"
                  type="tel"
                  inputMode="tel"
                  icon={Phone}
                  value={resetMobile}
                  onChange={(e) => {
                    setResetMobile(e.target.value)
                    clearFieldError('resetMobile')
                  }}
                  onBlur={() => setSingleFieldError('resetMobile', validateForgotField('resetMobile'))}
                  placeholder="Enter your mobile number"
                  disabled={loading}
                  autoComplete="tel"
                  error={fieldErrors.resetMobile}
                />

                <PasswordField
                  label="New Password"
                  name="resetPassword"
                  value={resetPassword}
                  onChange={(e) => {
                    setResetPassword(e.target.value)
                    clearFieldError('resetPassword')
                  }}
                  onBlur={() => setSingleFieldError('resetPassword', validateForgotField('resetPassword'))}
                  placeholder="Enter Password"
                  show={showResetPassword}
                  onToggleShow={() => setShowResetPassword((prev) => !prev)}
                  disabled={loading}
                  autoComplete="new-password"
                  error={fieldErrors.resetPassword}
                />

                <PasswordField
                  label="Confirm Password"
                  name="resetConfirmPassword"
                  value={resetConfirmPassword}
                  onChange={(e) => {
                    setResetConfirmPassword(e.target.value)
                    clearFieldError('resetConfirmPassword')
                  }}
                  onBlur={() => setSingleFieldError('resetConfirmPassword', validateForgotField('resetConfirmPassword'))}
                  placeholder="Confirm Password"
                  show={showResetConfirmPassword}
                  onToggleShow={() => setShowResetConfirmPassword((prev) => !prev)}
                  disabled={loading}
                  autoComplete="new-password"
                  error={fieldErrors.resetConfirmPassword}
                />

                {serverError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#363F4B] hover:bg-[#252c35] active:scale-[0.99] text-white py-2.5 px-4 rounded-xl font-semibold text-sm shadow-xs transition-all duration-200 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Resetting...' : 'Reset Password'}</span>
                </button>

                <p className="text-center text-xs sm:text-[13px] text-slate-500 pt-1">
                  Remembered your password?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-[#363F4B] hover:underline cursor-pointer"
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}

            {/* Pending Admin Approval Screen */}
            {mode === 'pending' && (
              <div className="text-center space-y-4 py-2">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Clock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-slate-900">
                    Request Sent — Waiting for Approval
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Tamari registration request send kareli che. Kripya admin approve kare tya sudhi wait karo.
                  </p>
                  <p className="text-xs text-slate-500">
                    {pendingApprovalInfo?.message || 'Your registration request has been sent. Please wait for admin approval.'}
                  </p>
                  {pendingApprovalInfo?.email && (
                    <p className="text-xs font-semibold text-slate-700 pt-1">
                      Account: {pendingApprovalInfo.email}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingApprovalInfo(null)
                    switchMode('login')
                  }}
                  className="w-full bg-[#363F4B] hover:bg-[#252c35] active:scale-[0.99] text-white py-2.5 px-4 rounded-xl font-semibold text-sm shadow-xs transition-all duration-200 cursor-pointer"
                >
                  Back to Login
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Minimal Footer */}
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 select-none">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>© {new Date().getFullYear()} {titleName}</span>
        </div>
      </div>
    </div>
  )
}
