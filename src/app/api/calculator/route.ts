import { NextResponse } from 'next/server'
import { z } from 'zod'

// Схема для входных данных калькулятора
const calculatorSchema = z.object({
  area: z.number().min(20).max(200),
  cleaningType: z.enum(['standard', 'deep', 'after_renovation']),
  roomsCount: z.number().int().min(1).max(10),
  bathroomsCount: z.number().int().min(0).max(5),
  extraServices: z.object({
    windows: z.boolean().optional(),
    fridge: z.boolean().optional(),
    oven: z.boolean().optional(),
    balcony: z.boolean().optional(),
  }).optional(),
  district: z.enum(['center', 'standard', 'distant']).optional(),
})

// Базовые цены (можно позже вынести в БД)
const BASE_PRICES = {
  standard: 500,   // руб/м²
  deep: 800,
  after_renovation: 1200,
}

const EXTRA_SERVICE_PRICES = {
  windows: 1500,
  fridge: 800,
  oven: 600,
  balcony: 1000,
}

const DISTRICT_COEFFICIENTS: Record<string, number> = {
  center: 1.2,
  standard: 1.0,
  distant: 0.9,
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validation = calculatorSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Неверные параметры', details: validation.error.issues },
        { status: 400 }
      )
    }

    const {
      area,
      cleaningType,
      roomsCount,
      bathroomsCount,
      extraServices,
      district,
    } = validation.data

    // 1. Базовая стоимость (площадь * цена за тип уборки)
    const basePrice = area * BASE_PRICES[cleaningType]

    // 2. Дополнительные услуги
    let extraTotal = 0
    if (extraServices) {
      if (extraServices.windows) extraTotal += EXTRA_SERVICE_PRICES.windows
      if (extraServices.fridge) extraTotal += EXTRA_SERVICE_PRICES.fridge
      if (extraServices.oven) extraTotal += EXTRA_SERVICE_PRICES.oven
      if (extraServices.balcony) extraTotal += EXTRA_SERVICE_PRICES.balcony
    }

    // 3. Районный коэффициент
    const coefficient = district ? (DISTRICT_COEFFICIENTS[district] || 1.0) : 1.0

    // 4. Итоговая стоимость
    const total = (basePrice + extraTotal) * coefficient

    const totalRounded = Math.round(total)

    return NextResponse.json({
      total: totalRounded,
      breakdown: {
        basePrice,
        extraTotal,
        districtCoefficient: coefficient,
      },
    })
  } catch (error) {
    console.error('Calculator error:', error)
    return NextResponse.json(
      { error: 'Внутренняя ошибка сервера' },
      { status: 500 }
    )
  }
}