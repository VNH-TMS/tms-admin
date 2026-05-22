import { NextResponse } from "next/server";

/**
 * Registration endpoint for admin app
 * Note: Admin application does not support user registration
 */
export async function POST(_request: Request) {
  return NextResponse.json(
    {
      message: "User registration is not available in the admin application.",
    },
    { status: 403 },
  );
}
