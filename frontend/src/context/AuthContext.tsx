'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useRouter, usePathname } from 'next/navigation';

export interface UserPermissions {
  jefe_administracion: boolean;
  administracion: boolean;
  logistica_lima: boolean;
  logistica_provincias: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  signOut: () => Promise<void>;
  isLoading: boolean;
  permissions: UserPermissions;
  hasRole: (role: keyof UserPermissions) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (!session && pathname !== '/login') {
        router.push('/login');
      } else if (session && pathname === '/login') {
        router.push('/');
      }
    }
  }, [session, isLoading, pathname, router]);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const appMeta = (user?.app_metadata || {}) as Record<string, any>;
  const userMeta = (user?.user_metadata || {}) as Record<string, any>;

  const isJefe = Boolean(appMeta.jefe_administracion ?? userMeta.jefe_administracion ?? false);

  const permissions: UserPermissions = {
    jefe_administracion: isJefe,
    administracion: isJefe || Boolean(appMeta.administracion ?? userMeta.administracion ?? false),
    logistica_lima: isJefe || Boolean(appMeta.logistica_lima ?? userMeta.logistica_lima ?? false),
    logistica_provincias: isJefe || Boolean(appMeta.logistica_provincias ?? userMeta.logistica_provincias ?? false),
  };

  const hasRole = (role: keyof UserPermissions) => {
    if (permissions.jefe_administracion) return true;
    return Boolean(permissions[role]);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        signOut,
        isLoading,
        permissions,
        hasRole
      }}
    >
      {!isLoading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
