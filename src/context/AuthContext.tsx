'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useRouter, usePathname } from 'next/navigation';

export interface UserProfile {
  ID_DetalleUsuario?: number;
  ID_Usuario: string;
  Nombre: string;
  Apellido: string;
}

export type RequerimientoProjectRole =
  | 'administracion_general'
  | 'administracion_requerimiento'
  | 'coordinador_requerimiento'
  | null;

export interface UserPermissions {
  administracion_general: boolean;
  administracion: boolean;
  logistica_lima: boolean;
  logistica_provincias: boolean;
  // IDs de proyecto donde el usuario actúa como administrador o coordinador de requerimientos
  administracion_requerimiento: number[];
  coordinador_requerimiento: number[];
}

export type RoleKey =
  | 'administracion_general'
  | 'administracion'
  | 'logistica_lima'
  | 'logistica_provincias'
  | 'administracion_requerimiento'
  | 'coordinador_requerimiento'
  | 'requerimientos';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  userProfile: UserProfile | null;
  fullName: string;
  signOut: () => Promise<void>;
  isLoading: boolean;
  permissions: UserPermissions;
  hasRole: (role: RoleKey, projectId?: number) => boolean;
  getRequerimientoRole: (projectId: number) => RequerimientoProjectRole;
}

// Normaliza valores de metadata (número, texto o arreglo) a una lista de IDs de proyecto válidos
function parseProjectIds(value: unknown): number[] {
  if (value === null || value === undefined || value === false || value === '') {
    return [];
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => Number(item))
      .filter((id) => Number.isInteger(id) && id > 0);
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? [value] : [];
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((id) => Number.isInteger(id) && id > 0);
  }
  return [];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const loadUserProfile = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setUserProfile(null);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('Detalle_Usuario')
        .select('ID_DetalleUsuario, ID_Usuario, Nombre, Apellido')
        .eq('ID_Usuario', currentUser.id)
        .maybeSingle();

      if (error) {
        console.warn('No se pudo leer Detalle_Usuario:', error.message);
        setUserProfile(null);
        return;
      }

      if (data) {
        setUserProfile(data as UserProfile);
        return;
      }

      // Si el usuario se registró con confirmación de correo pendiente, sincroniza Nombre y Apellido al primer inicio de sesión
      const meta = (currentUser.user_metadata || {}) as Record<string, any>;
      const pendingFirstName = typeof meta.nombre === 'string' ? meta.nombre.trim() : '';
      const pendingLastName = typeof meta.apellido === 'string' ? meta.apellido.trim() : '';

      if (pendingFirstName && pendingLastName) {
        const { data: inserted, error: insertError } = await supabase
          .from('Detalle_Usuario')
          .insert([
            {
              ID_Usuario: currentUser.id,
              Nombre: pendingFirstName,
              Apellido: pendingLastName,
            },
          ])
          .select('ID_DetalleUsuario, ID_Usuario, Nombre, Apellido')
          .single();

        if (!insertError && inserted) {
          setUserProfile(inserted as UserProfile);
          return;
        }
      }

      setUserProfile(null);
    } catch (err) {
      console.warn('Error cargando Detalle_Usuario:', err);
      setUserProfile(null);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const clearBrokenLocalSession = async () => {
      // Limpia tokens locales corruptos o expirados para evitar bucles de refresh_token
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Ignorar errores secundarios al limpiar el estado local
      }
    };

    const initializeSession = async () => {
      try {
        const {
          data: { session: currentSession },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.warn('Error recuperando la sesión de Supabase; limpiando sesión local:', error.message);
          await clearBrokenLocalSession();
          if (isMounted) {
            setSession(null);
            setUser(null);
            setUserProfile(null);
          }
          return;
        }

        if (isMounted) {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
        }
      } catch (err) {
        console.warn('Fallo inesperado al inicializar la sesión; limpiando sesión local:', err);
        await clearBrokenLocalSession();
        if (isMounted) {
          setSession(null);
          setUser(null);
          setUserProfile(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!isMounted) return;
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    loadUserProfile(user);
  }, [user, loadUserProfile]);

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
    try {
      await supabase.auth.signOut();
    } catch {
      // Si falla la petición remota, al menos se cierra la sesión localmente
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    } finally {
      setSession(null);
      setUser(null);
      setUserProfile(null);
      router.push('/login');
    }
  };

  const appMeta = (user?.app_metadata || {}) as Record<string, any>;
  const userMeta = (user?.user_metadata || {}) as Record<string, any>;

  const isAdminGeneral = Boolean(
    appMeta.administracion_general ?? userMeta.administracion_general ?? false
  );

  const adminRequerimientoProjects = parseProjectIds(
    appMeta.administracion_requerimiento ?? userMeta.administracion_requerimiento
  );
  const coordinadorRequerimientoProjects = parseProjectIds(
    appMeta.coordinador_requerimiento ?? userMeta.coordinador_requerimiento
  );
  const hasAnyRequerimientoRole =
    adminRequerimientoProjects.length > 0 || coordinadorRequerimientoProjects.length > 0;

  // administracion_requerimiento y coordinador_requerimiento también tienen acceso a Logística de Provincias (Obra)
  const permissions: UserPermissions = {
    administracion_general: isAdminGeneral,
    administracion: isAdminGeneral || Boolean(appMeta.administracion ?? userMeta.administracion ?? false),
    logistica_lima: isAdminGeneral || Boolean(appMeta.logistica_lima ?? userMeta.logistica_lima ?? false),
    logistica_provincias:
      isAdminGeneral ||
      Boolean(appMeta.logistica_provincias ?? userMeta.logistica_provincias ?? false) ||
      hasAnyRequerimientoRole,
    administracion_requerimiento: adminRequerimientoProjects,
    coordinador_requerimiento: coordinadorRequerimientoProjects,
  };

  const getRequerimientoRole = (projectId: number): RequerimientoProjectRole => {
    if (permissions.administracion_general) return 'administracion_general';
    if (permissions.administracion_requerimiento.includes(projectId)) {
      return 'administracion_requerimiento';
    }
    if (permissions.coordinador_requerimiento.includes(projectId)) {
      return 'coordinador_requerimiento';
    }
    return null;
  };

  const hasRole = (role: RoleKey, projectId?: number): boolean => {
    if (permissions.administracion_general) return true;

    switch (role) {
      case 'administracion_general':
        return permissions.administracion_general;
      case 'administracion':
        return permissions.administracion;
      case 'logistica_lima':
        return permissions.logistica_lima;
      case 'logistica_provincias':
        return permissions.logistica_provincias;
      case 'administracion_requerimiento':
        return projectId !== undefined
          ? permissions.administracion_requerimiento.includes(projectId)
          : permissions.administracion_requerimiento.length > 0;
      case 'coordinador_requerimiento':
        return projectId !== undefined
          ? permissions.coordinador_requerimiento.includes(projectId)
          : permissions.coordinador_requerimiento.length > 0;
      case 'requerimientos':
        return projectId !== undefined
          ? permissions.administracion_requerimiento.includes(projectId) ||
              permissions.coordinador_requerimiento.includes(projectId)
          : hasAnyRequerimientoRole;
      default:
        return false;
    }
  };

  const fullName = userProfile
    ? `${userProfile.Nombre} ${userProfile.Apellido}`.trim()
    : '';

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        userProfile,
        fullName,
        signOut,
        isLoading,
        permissions,
        hasRole,
        getRequerimientoRole,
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
