import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Типы уборки и их базовая стоимость за м² (дублируем из калькулятора, позже вынесем в общий модуль)
const SERVICE_TYPES = {
  standard: { name: 'Стандартная', pricePerSqm: 150, minPrice: 2000 },
  deep: { name: 'Генеральная', pricePerSqm: 250, minPrice: 4000 },
  after_renovation: { name: 'После ремонта', pricePerSqm: 350, minPrice: 6000 },
}

const ADDITIONAL_SERVICES = {
  window_cleaning: { name: 'Мойка окон', price: 1500 },
  fridge_cleaning: { name: 'Чистка холодильника', price: 800 },
  oven_cleaning: { name: 'Чистка духовки', price: 1000 },
  balcony_cleaning: { name: 'Уборка балкона', price: 1200 },
}

const DISTRICT_COEFFICIENTS: Record<string, number> = {
  center: 1.2,
  standard: 1.0,
  distant: 0.9,
}

// Схема валидации заказа (расширенная версия схемы калькулятора + адрес, дата, комментарий)
const orderSchema = z.object({
  area: z.number().min(20).max(200),
  serviceType: z.enum(['standard', 'deep', 'after_renovation']),
  roomsCount: z.number().int().min(1).max(10),
  bathroomsCount: z.number().int().min(1).max(5),
  additionalServices: z.array(z.enum(['window_cleaning', 'fridge_cleaning', 'oven_cleaning', 'balcony_cleaning'])).optional(),
  district: z.enum(['center', 'standard', 'distant']),
  address: z.string().min(5, 'Адрес должен быть не менее 5 символов'),
  date: z.string().datetime(), // ISO 8601
  comment: z.string().optional(),
})

// Функция для расчёта стоимости (такая же как в калькуляторе)
function calculatePrice(data: {
  area: number
  serviceType: 'standard' | 'deep' | 'after_renovation'
  additionalServices: string[]
  district: string
}) {
  const { area, serviceType, additionalServices, district } = data
  const service = SERVICE_TYPES[serviceType]

  let total = area * service.pricePerSqm
  if (total < service.minPrice) {
    total = service.minPrice
  }

  let additionalTotal = 0
  const selectedServices = additionalServices.map(code => ({
    code,
    name: ADDITIONAL_SERVICES[code as keyof typeof ADDITIONAL_SERVICES].name,
    price: ADDITIONAL_SERVICES[code as keyof typeof ADDITIONAL_SERVICES].price,
  }))

  for (const svc of selectedServices) {
    additionalTotal += svc.price
  }
  total += additionalTotal

  const coefficient = DISTRICT_COEFFICIENTS[district]
  total = total * coefficient

  return {
    total: Math.round(total),
    breakdown: {
      basePrice: area * service.pricePerSqm,
      minPriceApplied: area * service.pricePerSqm < service.minPrice,
      finalBasePrice: Math.max(area * service.pricePerSqm, service.minPrice),
      additionalServices: selectedServices,
      additionalTotal,
      districtCoefficient: coefficient,
    },
  }
}

export async function POST(request: Request) {
  try {
    // Проверяем авторизацию
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
    }

    // Находим пользователя по email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    const body = await request.json()
    const validation = orderSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Неверные параметры', details: validation.error.issues },
        { status: 400 }
      )
    }

    const data = validation.data

    // Рассчитываем стоимость
    const { total, breakdown } = calculatePrice({
      area: data.area,
      serviceType: data.serviceType,
      additionalServices: data.additionalServices || [],
      district: data.district,
    })

    // Создаём заказ в БД
    const order = await prisma.order.create({
      data: {
        userId: user.id,
        area: data.area,
        serviceType: data.serviceType,
        roomsCount: data.roomsCount,
        bathroomsCount: data.bathroomsCount,
        additionalServices: data.additionalServices || [],
        district: data.district,
        address: data.address,
        date: new Date(data.date),
        comment: data.comment,
        total,
        breakdown,
        status: 'pending',
      },
    })

    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    console.error('Order creation error:', error)
    return NextResponse.json(
      { error: 'Внутренняя ошибка сервера' },
      { status: 500 }
    )
  }
}