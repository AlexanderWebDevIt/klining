'use client'

import { useLayoutEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'

/** Сервер и первый клиентский проход совпадают: токен ещё не проверен (нет localStorage на сервере). */
type AuthState = 'pending' | 'authenticated' | 'guest'

export default function Header() {
  const [auth, setAuth] = useState<AuthState>('pending')
  const router = useRouter()
  const pathname = usePathname()

  useLayoutEffect(() => {
    const readToken = () => {
      setAuth(localStorage.getItem('token') ? 'authenticated' : 'guest')
    }
    readToken()

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'token' || e.key === null) readToken()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [pathname])

  const handleLogout = () => {
    localStorage.removeItem('token')
    setAuth('guest')
    router.push('/login')
  }

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="text-xl font-bold text-blue-600">
            Клининг-сервис
          </Link>

          <nav className="flex items-center space-x-4 min-h-[40px]" aria-busy={auth === 'pending'}>
            {auth === 'pending' && (
              <div className="flex items-center gap-3" aria-hidden>
                <span className="inline-block h-9 w-16 rounded-md bg-gray-100 animate-pulse" />
                <span className="inline-block h-9 w-28 rounded-md bg-gray-100 animate-pulse" />
              </div>
            )}
            {auth === 'guest' && (
              <>
                <Link
                  href="/login"
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md"
                >
                  Вход
                </Link>
                <Link
                  href="/register"
                  className="bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700"
                >
                  Регистрация
                </Link>
              </>
            )}
            {auth === 'authenticated' && (
              <>
                <Link
                  href="/calculator"
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md"
                >
                  Калькулятор
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-gray-700 hover:text-red-600 px-3 py-2 rounded-md"
                >
                  Выйти
                </button>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}
