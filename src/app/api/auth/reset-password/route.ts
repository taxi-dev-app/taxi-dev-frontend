import { NextResponse } from 'next/server';
import { adminUser } from '../../../../data/mock';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, email, password } = body;

    if (!token || !email || !password) {
      return NextResponse.json({ message: 'Token, email, and password are required.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ message: 'Password must be at least 6 characters long.' }, { status: 400 });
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
      console.warn('[Admin API] NestJS backend is offline. Falling back to local mock reset.', err);
    }

    const dbUser = dbUsers.find(
      (u) => u.email && u.email.toLowerCase() === email.toLowerCase()
    );

    if (dbUser) {
      const backendRole = dbUser.role?.toUpperCase();
      if (backendRole === 'ADMIN' || backendRole === 'CASHIER') {
        const expectedToken = `mock-reset-token-${dbUser.id}`;
        if (token === expectedToken) {
          return NextResponse.json({
            message: 'Password has been reset successfully.',
          });
        } else {
          return NextResponse.json({ message: 'Invalid or expired password reset token.' }, { status: 400 });
        }
      }
    }

    // 2. Mock User Fallbacks
    if (email.toLowerCase() === adminUser.email.toLowerCase()) {
      if (token === 'mock-reset-token-123456') {
        return NextResponse.json({
          message: 'Password has been reset successfully.',
        });
      } else {
        return NextResponse.json({ message: 'Invalid or expired password reset token.' }, { status: 400 });
      }
    }

    if (email.toLowerCase() === 'cashier@rtn-taxi.com') {
      if (token === 'mock-reset-token-cashier') {
        return NextResponse.json({
          message: 'Password has been reset successfully.',
        });
      } else {
        return NextResponse.json({ message: 'Invalid or expired password reset token.' }, { status: 400 });
      }
    }

    return NextResponse.json({ message: 'Invalid email address.' }, { status: 400 });
  } catch {
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

