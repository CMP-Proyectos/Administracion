'use client';

import React from 'react';
import AppLayout from './AppLayout';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { styles } from '@/theme/styles';
import { AuthProvider } from '../../context/AuthContext';
import { ProjectProvider } from '../../context/ProjectContext';

const theme = createTheme(styles.themeConfig);

function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <ProjectProvider>
          <AppLayout>
            {children}
          </AppLayout>
        </ProjectProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default ClientLayout;
