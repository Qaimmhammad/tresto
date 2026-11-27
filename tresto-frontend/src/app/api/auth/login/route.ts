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

    return NextResponse.json(
      {
        message: "Login failed",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}