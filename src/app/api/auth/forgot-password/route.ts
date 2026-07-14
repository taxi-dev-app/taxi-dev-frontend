import { NextResponse } from 'next/server';
import { adminUser } from '../../../../data/mock';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ message: 'Email address is required.' }, { status: 400 });
    }

    // 1. Attempt lookup in NestJS backend
    let dbUsers: any[] = [];
    try {
      const res = await fetch('http://localhost:3000/users', {
        cache: 'no-store'
      });
      if (res.ok) {
        dbUsers = await res.json();
      }
    } catch (err) {
      console.warn('[Admin API] NestJS backend is offline. Falling back to local mock lookup.', err);
    }

    const dbUser = dbUsers.find(
      (u) => u.email && u.email.toLowerCase() === email.toLowerCase()
    );

    if (dbUser) {
      const backendRole = dbUser.role?.toUpperCase();
      if (backendRole === 'ADMIN' || backendRole === 'CASHIER') {
        const resetToken = `mock-reset-token-${dbUser.id}`;
        return NextResponse.json({
          message: 'Password reset link generated.',
          token: resetToken,
          email: dbUser.email,
        });
      }
    }

    // 2. Mock User Fallback
    if (email.toLowerCase() === adminUser.email.toLowerCase()) {
      const resetToken = 'mock-reset-token-123456';
      return NextResponse.json({
        message: 'Password reset link generated.',
        token: resetToken,
        email: adminUser.email,
      });
    }

    // Cashier fallback
    if (email.toLowerCase() === 'cashier@rtn-taxi.com') {
      const resetToken = 'mock-reset-token-cashier';
      return NextResponse.json({
        message: 'Password reset link generated.',
        token: resetToken,
        email: 'cashier@rtn-taxi.com',
      });
    }

    return NextResponse.json({ message: 'No account found with this email address.' }, { status: 404 });
  } catch {
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

