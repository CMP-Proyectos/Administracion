'use client';
import { styles } from '@/theme/styles';

import React from 'react';
import { Box } from '@mui/material';
import Sidebar from './Sidebar';
import { usePathname } from 'next/navigation';

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  if (isLoginPage) {
    return <Box sx={styles.inline.s41}>{children}</Box>;
  }

  return (
    <Box sx={styles.layout.appWrapper}>
      <Sidebar />
      <Box sx={styles.layout.mainContent}>
        {children}
      </Box>
    </Box>
  );
}
