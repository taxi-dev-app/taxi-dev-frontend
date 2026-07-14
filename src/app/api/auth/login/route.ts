import { NextResponse } from 'next/server';
import { adminUser, superAdminUser } from '../../../../data/mock';

// Session duration: 8 hours (in milliseconds)
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export async function POST(request: Request) {
  const body = await request.json();
  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json({ message: 'Email and password are required.' }, { status: 400 });
  }

  // 1. Attempt to integrate with NestJS backend database
  let dbUsers: any[] = [];
  try {
    const res = await fetch('http://localhost:3000/users', {
      cache: 'no-store'
    });
    if (res.ok) {
      dbUsers = await res.json();
    }
  } catch (err) {
    console.warn('[Admin API] NestJS backend is offline or unreachable. Falling back to local mock authentication.', err);
  }

  // Search for the user in the database
  const dbUser = dbUsers.find(
    (u) => u.email && u.email.toLowerCase() === email.toLowerCase()
  );

  if (dbUser) {
    const backendRole = dbUser.role?.toUpperCase();
    let resolvedRole: 'superadmin' | 'admin' | 'cashier' | null = null;
    let expectedPassword = '';

    if (backendRole === 'ADMIN') {
      if (dbUser.adminLevel === 'super_admin') {
        resolvedRole = 'superadmin';
        expectedPassword = 'SuperAdmin123!';
      } else {
        resolvedRole = 'admin';
        expectedPassword = 'Admin123!';
      }
    } else if (backendRole === 'CASHIER') {
      resolvedRole = 'cashier';
      expectedPassword = 'Cashier123!';
    }

    if (resolvedRole) {
      if (password === expectedPassword) {
        const expiresAt = Date.now() + SESSION_DURATION_MS;
        return NextResponse.json({
          token: `db-jwt-token-${dbUser.id}`,
          expiresAt,
          user: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: resolvedRole,
            terminalId: resolvedRole === 'cashier' ? 'T-001' : undefined
          },
        });
      } else {
        return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
      }
    }
  }

  // 2. Local Mock Fallbacks for testing
  // Super Admin login fallback
  if (email === superAdminUser.email && password === superAdminUser.password) {
    const expiresAt = Date.now() + SESSION_DURATION_MS;
    return NextResponse.json({
      token: 'mock-jwt-token-superadmin',
      expiresAt,
      user: {
        name: superAdminUser.name,
        email: superAdminUser.email,
        role: 'superadmin' as const,
      },
    });
  }

  // Admin login fallback
  if (email === adminUser.email && password === adminUser.password) {
    const expiresAt = Date.now() + SESSION_DURATION_MS;
    return NextResponse.json({
      token: 'mock-jwt-token-admin',
      expiresAt,
      user: {
        name: adminUser.name,
        email: adminUser.email,
        role: 'admin' as const,
      },
    });
  }

  // Cashier login fallback
  if (email === 'cashier@rtn-taxi.com' && password === 'Cashier123!') {
    const expiresAt = Date.now() + SESSION_DURATION_MS;
    return NextResponse.json({
      token: 'mock-jwt-token-cashier',
      expiresAt,
      user: {
        name: 'Sophorn Sok (PP Cashier)',
        email: 'cashier@rtn-taxi.com',
        role: 'cashier' as const,
        terminalId: 'T-001'
      },
    });
  }

  return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
}

