'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  name: string | null
  phone: string | null
  role: string
  createdAt: string
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      // Если нет токена, перенаправляем на страницу входа
      router.push('/login')
      return
    }

    // Загружаем данные пользователя
    fetch('/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Не авторизован')
        }
        return res.json()
      })
      .then((data) => {
        setUser(data.user)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        localStorage.removeItem('token') // Удаляем невалидный токен
        router.push('/login')
      })
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Загрузка...</p>
      </div>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="max-w-md w-full space-y-4">
        <h1 className="text-2xl font-bold">Добро пожаловать!</h1>
        {user && (
          <div className="space-y-2">
            <p><strong>Имя:</strong> {user.name || 'Не указано'}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Телефон:</strong> {user.phone || 'Не указан'}</p>
            <p><strong>Роль:</strong> {user.role}</p>
            <p><strong>Дата регистрации:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="mt-4 w-full rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          Выйти
        </button>
      </div>
    </main>
  )
}