'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// Схема совпадает с `calculatorSchema` в `/api/calculator`
const formSchema = z.object({
  area: z.number().min(20, 'Площадь от 20 м²').max(200, 'Площадь до 200 м²'),
  cleaningType: z.enum(['standard', 'deep', 'after_renovation']),
  roomsCount: z.number().int().min(1).max(10),
  bathroomsCount: z.number().int().min(0).max(5),
  extraServices: z
    .object({
      windows: z.boolean().optional(),
      fridge: z.boolean().optional(),
      oven: z.boolean().optional(),
      balcony: z.boolean().optional(),
    })
    .optional(),
  district: z.enum(['center', 'standard', 'distant']),
})

type FormData = z.infer<typeof formSchema>

export default function CalculatorPage() {
  const [result, setResult] = useState<{ total: number; breakdown: any } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      area: 50,
      cleaningType: 'standard',
      roomsCount: 2,
      bathroomsCount: 1,
      extraServices: {
        windows: false,
        fridge: false,
        oven: false,
        balcony: false,
      },
      district: 'standard',
    },
  })

  const area = watch('area')
  const extraServices = watch('extraServices')

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Ошибка расчёта')
      setResult(json)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleExtraService = (key: 'windows' | 'fridge' | 'oven' | 'balcony') => {
    const current = extraServices ?? {}
    setValue(`extraServices.${key}`, !current[key], { shouldDirty: true })
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Калькулятор стоимости уборки</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Площадь */}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Площадь помещения (м²): {area}
          </label>
          <input
            type="range"
            min="20"
            max="200"
            step="1"
            {...register('area', { valueAsNumber: true })}
            className="w-full mt-2"
          />
          {errors.area && <p className="text-red-500 text-sm">{errors.area.message}</p>}
        </div>

        {/* Тип уборки */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Тип уборки</label>
          <select {...register('cleaningType')} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm">
            <option value="standard">Стандартная</option>
            <option value="deep">Генеральная</option>
            <option value="after_renovation">После ремонта</option>
          </select>
        </div>

        {/* Количество комнат и санузлов */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Количество комнат</label>
            <input
              type="number"
              {...register('roomsCount', { valueAsNumber: true })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
            />
            {errors.roomsCount && <p className="text-red-500 text-sm">{errors.roomsCount.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Количество санузлов</label>
            <input
              type="number"
              {...register('bathroomsCount', { valueAsNumber: true })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
            />
            {errors.bathroomsCount && <p className="text-red-500 text-sm">{errors.bathroomsCount.message}</p>}
          </div>
        </div>

        {/* Дополнительные услуги (чекбоксы) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Дополнительные услуги</label>
          <div className="space-y-2">
            {(
              [
                { key: 'windows' as const, label: 'Мойка окон' },
                { key: 'fridge' as const, label: 'Чистка холодильника' },
                { key: 'oven' as const, label: 'Чистка духовки' },
                { key: 'balcony' as const, label: 'Уборка балкона' },
              ] as const
            ).map((service) => (
              <label key={service.key} className="flex items-center">
                <input
                  type="checkbox"
                  checked={!!extraServices?.[service.key]}
                  onChange={() => toggleExtraService(service.key)}
                  className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                />
                <span className="ml-2 text-sm text-gray-700">{service.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Район (заглушка) */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Район</label>
          <select {...register('district')} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm">
            <option value="center">Центр (коэф. 1.2)</option>
            <option value="standard">Стандартный район (коэф. 1.0)</option>
            <option value="distant">Отдалённый район (коэф. 0.9)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Рассчитываем...' : 'Рассчитать стоимость'}
        </button>
      </form>

      {error && (
        <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 p-6 bg-green-50 rounded-md">
          <h2 className="text-xl font-semibold">Итоговая стоимость: {result.total} ₽</h2>
          <details className="mt-2 text-sm">
            <summary>Детали расчёта</summary>
            <pre className="mt-2 whitespace-pre-wrap">
              {JSON.stringify(result.breakdown, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  )
}