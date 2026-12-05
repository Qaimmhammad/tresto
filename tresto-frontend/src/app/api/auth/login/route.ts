import serverFetch, { ApiError } from "@/api/server-client"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

type LoginCredentials = {
  userName: string
  password: string
}

type LoginResponse = {
  message: string
  token: string
}

export async function POST(request: Request) {
  try {
    const { userName, password } =
      await request.json() as LoginCredentials

    const data = await serverFetch<LoginResponse>("/login", {
      method: "POST",
      body: JSON.stringify({
        user_name: userName,
        password,
      }),
    })

    const cookieStore = await cookies()

    cookieStore.set("access_token", data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14 
    })

    return NextResponse.json({
      message: data.message,
    })
  } catch (error){
    // Staff of a suspended / inactive restaurant cannot sign in.
    if (
      error instanceof ApiError &&
      error.status === 403 &&
      (error.data as { code?: string } | null)?.code === "restaurant_not_active"
    ) {
      return NextResponse.json(
        { message: "حساب المطعم غير نشط حالياً. يرجى التواصل مع الدعم." },
        { status: 403 }
      )
    }

    // Wrong username or password (the API answers 404), or missing fields.
    if (error instanceof ApiError && [401, 404, 422].includes(error.status)) {
      return NextResponse.json(
        { message: "اسم المستخدم أو كلمة المرور غير صحيحة." },
        { status: 401 }
      )
    }

    if (error instanceof ApiError && error.status === 429) {
      return NextResponse.json(
        { message: "محاولات كثيرة. يرجى الانتظار دقيقة ثم المحاولة مجدداً." },
        { status: 429 }
      )
    }

    console.error("Login failed:", error)

    return NextResponse.json(
      { message: "تعذر تسجيل الدخول بسبب مشكلة في الخادم. حاول مرة أخرى بعد قليل." },
      { status: 500 }
    )
  }
}
