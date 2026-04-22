import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'tms-admin',
    message: 'Hello World demo endpoint',
    timestamp: new Date().toISOString(),
  });
}
