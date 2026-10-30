import { styles } from '@/theme/styles';
import React from 'react';
import ClientLayout from '../components/layout/ClientLayout';

export const metadata = {
  title: 'Sistema de Administración',
  description: 'Sistema de administración de materiales, proveedores y órdenes de compra',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body style={styles.inline.s1}>
        <ClientLayout>
          {children}
        </ClientLayout>
      </body>
    </html>
  );
}
