const palette = {
  primary: '#003366',
  primaryLight: '#004B93',
  primaryDark: '#001F3F',
  secondary: '#E2E8F0',
  accent: '#0284C7',
  accentHover: '#0369A1',
  accentLight: '#E0F2FE',
  skyBright: '#38BDF8',
  purple: '#7E22CE',
  purpleHover: '#6B21A8',
  purpleDeep: '#6D28D9',
  purpleLight: '#F3E8FF',
  purpleSoft: '#EDE9FE',
  purpleBorder: '#D8B4FE',
  purpleSurface: '#FAF5FF',
  navy: '#0F172A',
  activeNavy: '#004080',
  orange: '#FF6600',
  white: '#FFFFFF',
  slateDark: '#1E293B',
  slate: '#334155',
  slateLight: '#64748B',
  slateMuted: '#94A3B8',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  borderDashed: '#CBD5E1',
  error: '#EF4444',
  errorDark: '#DC2626',
  errorDeep: '#B91C1C',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  warningDark: '#D97706',
  warningDeep: '#92400E',
  warningLight: '#FEF3C7',
  warningBorder: '#FDE68A',
  success: '#10B981',
  successDark: '#16A34A',
  successDeep: '#15803D',
  successTextDark: '#03543F',
  successLight: '#DCFCE7',
  successSoft: '#DEF7EC',
  successBorder: '#BCF0DA',
  tealDark: '#047857',
};

const customScrollbar = {
  '&::-webkit-scrollbar': { width: '6px', height: '6px' },
  '&::-webkit-scrollbar-track': { background: 'transparent' },
  '&::-webkit-scrollbar-thumb': { background: '#CBD5E1', borderRadius: '3px' },
  '&::-webkit-scrollbar-thumb:hover': { background: '#94A3B8' },
};

const cardBase = {
  backgroundColor: palette.surface,
  borderRadius: '16px',
  boxShadow: '0 4px 6px -1px rgba(15, 23, 42, 0.03), 0 2px 4px -2px rgba(15, 23, 42, 0.03)',
  border: '1px solid rgba(226, 232, 240, 0.8)',
  overflow: 'hidden',
  transition: 'box-shadow 0.2s ease, transform 0.2s ease',
};

const buttonPrimaryBase = {
  backgroundColor: palette.primary,
  color: '#FFFFFF',
  textTransform: 'none',
  fontWeight: 600,
  borderRadius: '10px',
  padding: '9px 20px',
  boxShadow: '0 4px 12px rgba(0, 51, 102, 0.18)',
  transition: 'all 0.2s ease',
  '&:hover': {
    backgroundColor: palette.primaryLight,
    boxShadow: '0 6px 16px rgba(0, 51, 102, 0.25)',
    transform: 'translateY(-1px)',
  },
};

const buttonSecondaryBase = {
  backgroundColor: '#FFFFFF',
  color: palette.slateDark,
  border: `1px solid ${palette.border}`,
  textTransform: 'none',
  fontWeight: 600,
  borderRadius: '10px',
  padding: '8px 18px',
  transition: 'all 0.2s ease',
  '&:hover': {
    backgroundColor: palette.background,
    borderColor: palette.borderDashed,
  },
};

const inputBase = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    transition: 'all 0.2s ease',
    '& fieldset': {
      borderColor: palette.border,
    },
    '&:hover fieldset': {
      borderColor: palette.slateMuted,
    },
    '&.Mui-focused fieldset': {
      borderColor: palette.primary,
      borderWidth: '1.5px',
    },
  },
};

export const styles: any = {
  palette,
  themeConfig: {
    typography: {
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    },
  },

  globalCss: `
    body, * {
      box-sizing: border-box;
    }
    ::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    ::-webkit-scrollbar-track {
      background: #F1F5F9;
    }
    ::-webkit-scrollbar-thumb {
      background: #CBD5E1;
      border-radius: 4px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #94A3B8;
    }
  `,

  bodyStyle: {
    margin: 0,
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    backgroundColor: palette.background,
    color: palette.navy,
  },

  hiddenInputStyle: {
    display: 'none',
  },

  layout: {
    appWrapper: {
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: '#F6F8FB',
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    },
    sidebar: {
      width: 260,
      flexShrink: 0,
      backgroundColor: '#003366',
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column' as const,
      borderRight: '1px solid rgba(15, 23, 42, 0.08)',
    },
    sidebarHeader: {
      padding: '24px 20px',
      fontSize: '1.25rem',
      fontWeight: 700,
      color: '#FFFFFF',
      borderBottom: '1px solid rgba(255,255,255,0.1)',
    },
    navItem: {
      padding: '12px 20px',
      color: 'rgba(255, 255, 255, 0.7)',
      textDecoration: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      fontWeight: 600,
      transition: 'all 0.2s',
      '&:hover': {
        backgroundColor: '#004080',
        color: '#FFFFFF',
      },
    },
    navItemActive: {
      backgroundColor: '#004080',
      color: '#FF6600',
      borderRight: '4px solid #FF6600',
    },
    mainContent: {
      flexGrow: 1,
      minWidth: 0,
      padding: '32px',
      overflow: 'auto',
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '24px',
    },
    container: {
      minHeight: '100vh',
      backgroundColor: palette.background,
      display: 'flex',
    },
    mainContentShift: (sidebarOpen = true) => ({
      flexGrow: 1,
      padding: { xs: '16px', md: '28px 36px' },
      transition: 'margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      width: '100%',
      maxWidth: sidebarOpen ? 'calc(100vw - 260px)' : 'calc(100vw - 72px)',
      overflowX: 'hidden',
    }),
    pageContainer: {
      pb: 6,
    },
    salidasPageContainer: {
      width: '100%',
      minHeight: '100vh',
      backgroundColor: palette.background,
      p: 3,
    },
    pageHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '28px',
      paddingBottom: '16px',
      borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
      flexWrap: 'wrap',
      gap: 2,
    },
    headerRowWrap: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      mb: 3,
      flexWrap: 'wrap',
      gap: 2,
    },
    backNavRow: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      mb: 1,
    },
    actionsRow: {
      display: 'flex',
      gap: 1.5,
      alignItems: 'center',
    },
    searchWrapper: {
      mb: 3,
    },
    searchWrapperCompact: {
      mb: 2,
    },
    centeredLoader: {
      display: 'flex',
      justifyContent: 'center',
      py: 8,
    },
    centeredLoaderSky: {
      display: 'flex',
      justifyContent: 'center',
      py: 8,
      '& .MuiCircularProgress-root': {
        color: palette.accent,
      },
    },
    centeredLoaderWithGap: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      py: 10,
      gap: 2,
    },
    grid2Cols: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
      gap: 2,
    },
    grid3Cols: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' },
      gap: 2,
    },
    grid3ColsSpaced: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' },
      gap: 2.5,
      pt: 1,
      alignItems: 'flex-start',
    },
    gridAutoCards: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: 2.5,
      mb: 4,
    },
    gridKpi4: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
      gap: 2.5,
      mb: 3.5,
    },
    gridKpi3: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
      gap: 2,
      mb: 3,
    },
    gridProjectModules: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
      gap: 3,
    },
    card: cardBase,
    customScrollbar,
  },

  sidebar: {
    drawer: (width: number) => ({
      width,
      flexShrink: 0,
      '& .MuiDrawer-paper': {
        width,
        boxSizing: 'border-box',
        backgroundColor: palette.navy,
        color: '#FFFFFF',
        borderRight: '1px solid rgba(255, 255, 255, 0.06)',
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        overflowX: 'hidden',
        boxShadow: '4px 0 24px rgba(0, 0, 0, 0.15)',
        display: 'flex',
        flexDirection: 'column',
      },
    }),
    header: (open: boolean) => ({
      display: 'flex',
      alignItems: 'center',
      justifyContent: open ? 'space-between' : 'center',
      padding: open ? '20px 18px' : '20px 8px',
      minHeight: '68px',
      flexShrink: 0,
    }),
    logoGroup: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      overflow: 'hidden',
    },
    logoBadge: (open: boolean) => ({
      width: 36,
      height: 36,
      borderRadius: '10px',
      background: 'linear-gradient(135deg, #003366 0%, #0284C7 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)',
      flexShrink: 0,
      ...(open ? {} : { mb: 0 }),
    }),
    logoIcon: {
      color: '#FFFFFF',
      fontSize: 20,
    },
    logoTitle: {
      fontWeight: 800,
      fontSize: '1.1rem',
      letterSpacing: '0.5px',
      background: 'linear-gradient(90deg, #FFFFFF 0%, #CBD5E1 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      whiteSpace: 'nowrap',
    },
    toggleBtn: (open: boolean) => ({
      color: palette.slateMuted,
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
      borderRadius: '8px',
      padding: '6px',
      display: open ? 'inline-flex' : 'none',
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    }),
    collapsedToggleWrapper: {
      display: 'flex',
      justifyContent: 'center',
      pb: 1.5,
      flexShrink: 0,
    },
    collapsedToggleBtn: {
      color: palette.slateMuted,
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
      borderRadius: '8px',
      padding: '6px',
      '&:hover': { color: '#FFFFFF', backgroundColor: 'rgba(255, 255, 255, 0.1)' },
    },
    projectSelectorWrapper: {
      px: 2,
      pb: 2,
      flexShrink: 0,
    },
    projectSelectorBox: {
      backgroundColor: 'rgba(255, 255, 255, 0.04)',
      borderRadius: '12px',
      p: 1.5,
      border: '1px solid rgba(255, 255, 255, 0.08)',
    },
    projectSelectorTopRow: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      mb: 1,
    },
    projectSelectorTitleGroup: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.8,
    },
    projectSelectorIcon: {
      fontSize: 16,
      color: palette.skyBright,
    },
    projectSelectorLabel: {
      color: palette.slateMuted,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      fontSize: '0.68rem',
    },
    projectNewBtn: {
      color: palette.skyBright,
      p: 0.3,
      '&:hover': { backgroundColor: 'rgba(56, 189, 248, 0.15)' },
    },
    projectNewIcon: {
      fontSize: 16,
    },
    projectSelect: {
      color: '#FFFFFF',
      fontSize: '0.84rem',
      fontWeight: 600,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      borderRadius: '8px',
      '& .MuiSelect-select': { py: 1, px: 1.5 },
      '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255, 255, 255, 0.12)' },
      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(56, 189, 248, 0.4)' },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: palette.skyBright },
      '& .MuiSvgIcon-root': { color: palette.slateMuted },
    },
    projectMenuPaper: {
      backgroundColor: palette.slateDark,
      color: '#FFFFFF',
      borderRadius: '10px',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      mt: 0.5,
    },
    projectMenuItemEmpty: {
      fontSize: '0.82rem',
      color: palette.slateMuted,
      fontStyle: 'italic',
    },
    projectMenuItem: {
      fontSize: '0.84rem',
      fontWeight: 500,
      '&.Mui-selected': { backgroundColor: 'rgba(2, 132, 199, 0.25)', fontWeight: 700 },
      '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.06)' },
    },
    divider: {
      backgroundColor: 'rgba(255, 255, 255, 0.06)',
      mx: 2,
      flexShrink: 0,
    },
    dividerSpaced: {
      backgroundColor: 'rgba(255, 255, 255, 0.06)',
      mx: 2,
      my: 1.5,
      flexShrink: 0,
    },
    navScrollArea: {
      flexGrow: 1,
      overflowY: 'auto',
      overflowX: 'hidden',
      ...customScrollbar,
    },
    navList: {
      px: 1.5,
      pt: 1.5,
    },
    projectModulesList: {
      px: 1.5,
      pb: 3,
    },
    nestedSubList: {
      pl: 2,
    },
    sectionHeading: {
      px: 1.5,
      pb: 0.8,
      display: 'block',
      color: palette.slateLight,
      fontWeight: 700,
      fontSize: '0.68rem',
      textTransform: 'uppercase',
      letterSpacing: '0.8px',
    },
    projectSectionHeading: {
      px: 1.5,
      pb: 0.8,
      display: 'block',
      color: palette.skyBright,
      fontWeight: 700,
      fontSize: '0.68rem',
      textTransform: 'uppercase',
      letterSpacing: '0.8px',
    },
    listItem: {
      mb: 0.5,
    },
    listItemTopSpaced: {
      mb: 0.5,
      mt: 0.5,
    },
    subListItem: {
      mb: 0.3,
    },
    subListItemTopSpaced: {
      mb: 0.3,
      mt: 0.5,
    },
    navButton: (open: boolean, active: boolean) => ({
      borderRadius: '10px',
      minHeight: 44,
      justifyContent: open ? 'initial' : 'center',
      px: 2,
      py: 1,
      backgroundColor: active ? 'rgba(2, 132, 199, 0.15)' : 'transparent',
      borderLeft: active ? `3px solid ${palette.skyBright}` : '3px solid transparent',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: active ? 'rgba(2, 132, 199, 0.22)' : 'rgba(255, 255, 255, 0.04)',
      },
    }),
    subNavButton: (active: boolean) => ({
      borderRadius: '8px',
      minHeight: 36,
      pl: 4,
      pr: 1.5,
      py: 0.6,
      backgroundColor: active ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
      '&:hover': {
        backgroundColor: active ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255, 255, 255, 0.04)',
      },
    }),
    navIcon: (open: boolean, active: boolean) => ({
      minWidth: 0,
      mr: open ? 1.8 : 'auto',
      justifyContent: 'center',
      color: active ? palette.skyBright : palette.slateMuted,
      transition: 'color 0.2s ease',
    }),
    subNavIcon: (active: boolean) => ({
      minWidth: 28,
      color: active ? palette.skyBright : palette.slateLight,
      '& .MuiSvgIcon-root': { fontSize: '1.1rem' },
    }),
    navTextPrimary: (active: boolean) => ({
      fontSize: '0.875rem',
      fontWeight: active ? 600 : 400,
      color: active ? '#FFFFFF' : '#CBD5E1',
      letterSpacing: '0.2px',
    }),
    subNavTextPrimary: (active: boolean) => ({
      fontSize: '0.8rem',
      fontWeight: active ? 600 : 400,
      color: active ? '#FFFFFF' : palette.slateMuted,
    }),
    expandIcon: (active: boolean) => ({
      color: active ? palette.skyBright : palette.slateLight,
      fontSize: 18,
    }),
    footerBox: {
      mt: 'auto',
      pt: 1,
      pb: 2,
      px: 1.5,
      flexShrink: 0,
    },
    footerDivider: {
      backgroundColor: 'rgba(255, 255, 255, 0.06)',
      mb: 2,
      mx: 0.5,
    },
    userCard: (open: boolean) => ({
      display: 'flex',
      alignItems: 'center',
      justifyContent: open ? 'space-between' : 'center',
      flexDirection: open ? 'row' : 'column',
      gap: open ? 1 : 1.5,
      p: open ? 1.2 : 0.8,
      borderRadius: '12px',
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
      border: '1px solid rgba(255, 255, 255, 0.06)',
    }),
    userIdentityRow: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.2,
      overflow: 'hidden',
    },
    userAvatar: {
      width: 34,
      height: 34,
      backgroundColor: palette.accent,
      fontSize: '0.9rem',
      fontWeight: 700,
      flexShrink: 0,
    },
    userInfoText: {
      overflow: 'hidden',
    },
    userEmail: {
      color: '#FFFFFF',
      fontWeight: 600,
      fontSize: '0.78rem',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    userRoleChip: {
      mt: 0.3,
      height: 18,
      fontSize: '0.62rem',
      fontWeight: 700,
      backgroundColor: 'rgba(56, 189, 248, 0.15)',
      color: palette.skyBright,
      border: '1px solid rgba(56, 189, 248, 0.3)',
    },
    logoutBtn: {
      color: palette.slateMuted,
      p: 0.8,
      borderRadius: '8px',
      '&:hover': {
        color: '#F87171',
        backgroundColor: 'rgba(239, 68, 68, 0.12)',
      },
    },
  },

  permissionGuard: {
    loaderBox: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '60vh',
    },
    loaderSpinner: {
      color: palette.primary,
    },
    wrapper: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '65vh',
      px: 2,
    },
    paper: {
      maxWidth: 480,
      width: '100%',
      p: 4.5,
      borderRadius: '20px',
      textAlign: 'center',
      border: '1px solid rgba(226, 232, 240, 0.9)',
      boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.05)',
      backgroundColor: '#FFFFFF',
    },
    iconCircle: {
      width: 68,
      height: 68,
      borderRadius: '50%',
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      mx: 'auto',
      mb: 2.5,
    },
    lockIcon: {
      fontSize: 34,
      color: palette.error,
    },
    title: {
      fontWeight: 800,
      color: palette.navy,
      mb: 1,
    },
    description: {
      color: palette.slateLight,
      mb: 3,
      lineHeight: 1.6,
    },
    roleInlineBadge: {
      display: 'inline-block',
      mt: 1,
      px: 1.5,
      py: 0.4,
      borderRadius: '6px',
      backgroundColor: palette.surfaceAlt,
      color: palette.navy,
      fontWeight: 700,
      fontSize: '0.8rem',
    },
  },

  components: {
    card: {
      backgroundColor: '#FFFFFF',
      borderRadius: '22px',
      padding: '24px',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
      border: '1px solid rgba(15, 23, 42, 0.08)',
    },
    statsCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: '22px',
      padding: '24px',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
      border: '1px solid rgba(15, 23, 42, 0.08)',
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '8px',
    },
    statValue: {
      fontSize: '2rem',
      fontWeight: 700,
      color: '#172033',
    },
    statLabel: {
      fontSize: '0.875rem',
      color: '#667085',
      fontWeight: 500,
    },
    tableContainer: {
      backgroundColor: '#FFFFFF',
      borderRadius: '22px',
      border: '1px solid rgba(15, 23, 42, 0.08)',
      overflow: 'hidden',
    },
    tableHeaderCell: {
      backgroundColor: '#F6F8FB',
      color: '#667085',
      fontWeight: 600,
      fontSize: '0.875rem',
      borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
      padding: '16px',
    },
    tableCell: {
      color: '#172033',
      borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
      padding: '16px',
      fontSize: '0.875rem',
    },
    modalPaper: {
      borderRadius: '22px',
      padding: '24px',
      maxWidth: '600px',
      width: '100%',
    },
    buttonPrimary: buttonPrimaryBase,
    buttonPrimaryNoWrap: {
      ...buttonPrimaryBase,
      whiteSpace: 'nowrap',
      px: 2.5,
    },
    buttonSecondary: buttonSecondaryBase,
    buttonPurple: {
      ...buttonPrimaryBase,
      backgroundColor: palette.purple,
      '&:hover': {
        backgroundColor: palette.purpleHover,
      },
    },
    buttonSky: {
      ...buttonPrimaryBase,
      backgroundColor: palette.accent,
      '&:hover': {
        backgroundColor: palette.accentHover,
      },
    },
    buttonSuccess: {
      ...buttonPrimaryBase,
      backgroundColor: palette.successDark,
      '&:hover': {
        backgroundColor: palette.successDeep,
      },
    },
    buttonWarning: {
      ...buttonPrimaryBase,
      backgroundColor: palette.warningDark,
      '&:hover': {
        backgroundColor: '#B45309',
      },
    },
    buttonDanger: {
      backgroundColor: palette.error,
      color: '#FFFFFF',
      textTransform: 'none',
      fontWeight: 600,
      borderRadius: '10px',
      padding: '8px 20px',
      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)',
      '&:hover': {
        backgroundColor: palette.errorDark,
      },
    },
    buttonBack: {
      color: palette.slateLight,
      textTransform: 'none',
      fontWeight: 600,
    },
    buttonRefresh: {
      textTransform: 'none',
    },
    buttonOutlineRounded: {
      textTransform: 'none',
      borderRadius: '8px',
    },
    buttonOutlinePill: {
      textTransform: 'none',
      borderRadius: '12px',
      py: 0.8,
      px: 2,
    },
    buttonOutlineBold: {
      textTransform: 'none',
      fontWeight: 600,
    },
    buttonOutlinePurple: {
      textTransform: 'none',
      borderRadius: '8px',
      fontWeight: 600,
      color: palette.purple,
      borderColor: palette.purple,
    },
    buttonMaintenance: {
      textTransform: 'none',
      fontSize: '0.8rem',
      fontWeight: 600,
      color: palette.purple,
      borderColor: palette.purpleBorder,
      '&:hover': {
        backgroundColor: palette.purpleSurface,
        borderColor: palette.purple,
      },
    },
    buttonFileView: {
      textTransform: 'none',
      fontSize: '0.78rem',
      py: 0.2,
    },
    buttonPhotoLink: {
      textTransform: 'none',
      p: 0,
      fontSize: '0.75rem',
      color: palette.accent,
    },
    buttonTechSpecs: {
      textTransform: 'none',
      color: palette.purple,
      fontWeight: 600,
      fontSize: '0.8rem',
      p: 0,
    },
    input: inputBase,
    inputFlex1: {
      ...inputBase,
      flex: 1,
    },
    tableHeader: {
      backgroundColor: palette.background,
      '& .MuiTableCell-head': {
        color: palette.slateLight,
        fontWeight: 700,
        fontSize: '0.75rem',
        textTransform: 'uppercase',
        letterSpacing: '0.6px',
        borderBottom: `1px solid ${palette.border}`,
        padding: '14px 16px',
      },
    },
    tableRow: {
      transition: 'background-color 0.15s ease',
      '&:hover': {
        backgroundColor: '#F8FAFC !important',
      },
      '& .MuiTableCell-body': {
        fontSize: '0.875rem',
        color: palette.slateDark,
        borderBottom: `1px solid ${palette.surfaceAlt}`,
        padding: '14px 16px',
      },
    },
    tableRowClickable: {
      transition: 'background-color 0.15s ease',
      cursor: 'pointer',
      '&:hover': {
        backgroundColor: '#F8FAFC !important',
      },
      '& .MuiTableCell-body': {
        fontSize: '0.875rem',
        color: palette.slateDark,
        borderBottom: `1px solid ${palette.surfaceAlt}`,
        padding: '14px 16px',
      },
    },
    searchBarWrapper: {
      mb: 3,
      display: 'flex',
      alignItems: 'center',
      maxWidth: 440,
      backgroundColor: '#FFFFFF',
      borderRadius: '12px',
      boxShadow: '0 2px 4px rgba(15, 23, 42, 0.03)',
      border: '1px solid rgba(226, 232, 240, 0.9)',
      transition: 'all 0.2s ease',
      '&:focus-within': {
        borderColor: palette.primary,
        boxShadow: '0 0 0 3px rgba(0, 51, 102, 0.08)',
      },
    },
    searchBarIcon: {
      color: palette.slateMuted,
      fontSize: 20,
    },
    searchBarInput: {
      '& fieldset': { border: 'none' },
      '& .MuiInputBase-input': {
        py: 1.3,
        fontSize: '0.875rem',
        color: palette.slateDark,
        '&::placeholder': {
          color: palette.slateMuted,
          opacity: 1,
        },
      },
    },
    iconButtonMenu: {
      color: palette.slateLight,
      '&:hover': {
        color: palette.navy,
        backgroundColor: 'rgba(0, 51, 102, 0.08)',
      },
    },
    iconButtonNavy: {
      color: palette.navy,
    },
    iconButtonDanger: {
      color: palette.error,
    },
    iconButtonHoverDanger: {
      color: palette.slateLight,
      '&:hover': {
        color: palette.error,
      },
    },
    iconButtonActionHover: (color: string, bgHover: string) => ({
      color: palette.slateLight,
      '&:hover': {
        color,
        backgroundColor: bgHover,
      },
    }),
    contextMenuPaper: {
      borderRadius: '14px',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
      minWidth: 200,
      py: 0.5,
    },
    contextMenuItem: {
      fontSize: '0.88rem',
      gap: 1.5,
      py: 1.1,
    },
    contextMenuItemSuccess: {
      fontSize: '0.88rem',
      gap: 1.5,
      py: 1.1,
      color: palette.successDark,
      fontWeight: 600,
    },
    contextMenuItemDanger: {
      fontSize: '0.88rem',
      gap: 1.5,
      py: 1.1,
      color: 'error.main',
      fontWeight: 600,
    },
    menuDivider: {
      my: 0.5,
    },
    alertRounded: {
      mb: 3,
      borderRadius: '12px',
    },
    alertCompact: {
      mb: 2,
      borderRadius: 2,
    },
    tabsPaper: {
      borderRadius: 2,
      border: `1px solid ${palette.border}`,
      mb: 3,
      p: 0.5,
    },
    tabItem: {
      fontWeight: 700,
      textTransform: 'none',
      fontSize: '0.88rem',
    },
  },

  dialogs: {
    paperRounded: {
      borderRadius: '16px',
      boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
    },
    paperRoundedSm: {
      borderRadius: '16px',
      p: 0.5,
    },
    paperRounded18: {
      borderRadius: '18px',
    },
    paperRounded20: {
      borderRadius: '20px',
      maxHeight: '92vh',
    },
    paperRounded22: {
      borderRadius: '22px',
      maxHeight: '92vh',
    },
    paperRoundedPadded: {
      borderRadius: '20px',
      p: 1,
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: palette.background,
      borderBottom: `1px solid ${palette.border}`,
      py: 2,
      px: 3,
    },
    headerWithIcon: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      backgroundColor: palette.background,
      borderBottom: `1px solid ${palette.border}`,
      py: 2,
      px: 3,
    },
    headerSub: {
      backgroundColor: palette.background,
      borderBottom: `1px solid ${palette.border}`,
      py: 2,
      px: 3,
    },
    headerDarkNavy: {
      backgroundColor: palette.navy,
      color: '#FFFFFF',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      py: 2,
      px: 3,
    },
    titleNavy: {
      fontWeight: 800,
      color: palette.navy,
    },
    titleWhite: {
      fontWeight: 800,
      color: '#FFFFFF',
    },
    subtitleLight: {
      color: palette.slateLight,
    },
    subtitleWhiteMuted: {
      color: 'rgba(255, 255, 255, 0.7)',
    },
    closeBtn: {
      color: palette.slateMuted,
      '&:hover': {
        color: palette.navy,
        backgroundColor: palette.surfaceAlt,
      },
    },
    closeBtnLight: {
      color: 'rgba(255, 255, 255, 0.7)',
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
      },
    },
    contentPadded: {
      p: 3,
    },
    contentScrollable: {
      p: 3,
      overflowY: 'auto',
    },
    contentTopSpaced: {
      p: 3,
      pt: '28px !important',
    },
    contentCentered: {
      p: 3,
      textAlign: 'center',
    },
    actionsFooter: {
      p: 2,
      px: 3,
      backgroundColor: palette.background,
      borderTop: `1px solid ${palette.border}`,
      gap: 1,
    },
    sectionTitle: {
      fontWeight: 800,
      color: palette.navy,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      mb: 1.5,
    },
    summaryBox: {
      mb: 2.5,
      p: 2,
      backgroundColor: palette.background,
      borderRadius: '12px',
      border: '1px solid rgba(15, 23, 42, 0.08)',
    },
    itemCardPaper: {
      p: 2,
      borderRadius: '14px',
      border: `1px solid ${palette.border}`,
      backgroundColor: palette.background,
    },
    uploadDropzone: {
      flex: 1,
      p: 2,
      border: `1px dashed ${palette.borderDashed}`,
      borderRadius: '12px',
      textAlign: 'center',
    },
    uploadDropzoneInteractive: (hasFile: boolean) => ({
      border: '2px dashed',
      borderColor: hasFile ? palette.purple : palette.borderDashed,
      borderRadius: '12px',
      p: 2.5,
      textAlign: 'center',
      backgroundColor: hasFile ? palette.purpleSurface : palette.background,
      cursor: 'pointer',
      transition: 'all 0.2s',
      '&:hover': {
        borderColor: palette.purple,
        backgroundColor: palette.purpleSurface,
      },
    }),
    photoZoomImg: {
      maxWidth: '100%',
      maxHeight: '75vh',
      objectFit: 'contain',
      borderRadius: '12px',
    },
    photoModalImg: {
      maxWidth: '100%',
      maxHeight: '450px',
      borderRadius: 2,
      border: `1px solid ${palette.border}`,
      objectFit: 'contain',
    },
    photoPreviewSmall: {
      maxHeight: 150,
      borderRadius: 8,
      objectFit: 'contain' as const,
      border: `1px solid ${palette.border}`,
    },
    photoThumbObs: {
      width: 80,
      height: 60,
      objectFit: 'cover' as const,
      borderRadius: 6,
      border: `1px solid ${palette.borderDashed}`,
    },
    obsEvidenceBox: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      mt: 1,
      p: 1,
      backgroundColor: palette.surfaceAlt,
      borderRadius: '8px',
    },
    confirmDeleteIconBox: {
      width: 48,
      height: 48,
      borderRadius: '12px',
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      mb: 2,
    },
    confirmWarningIcon: {
      color: palette.error,
      fontSize: 26,
    },
  },

  chips: {
    activo: {
      backgroundColor: palette.purpleLight,
      color: palette.purple,
      fontWeight: 700,
      fontSize: '0.65rem',
      height: 18,
      borderRadius: '4px',
    },
    caracteristica: {
      fontSize: '0.72rem',
      height: 22,
      backgroundColor: palette.surfaceAlt,
      color: palette.slate,
      fontWeight: 600,
    },
    caracteristicaPurple: {
      fontSize: '0.68rem',
      height: 20,
      backgroundColor: palette.purpleLight,
      color: palette.purple,
      fontWeight: 600,
      borderRadius: '6px',
    },
    caracteristicaSoftPurple: {
      fontSize: '0.68rem',
      height: 20,
      backgroundColor: palette.purpleSoft,
      color: palette.purpleDeep,
    },
    caracteristicaMore: {
      fontSize: '0.68rem',
      height: 20,
    },
    almacen: {
      backgroundColor: palette.surfaceAlt,
      color: palette.slate,
      fontWeight: 600,
      fontSize: '0.78rem',
    },
    almacenPurple: {
      backgroundColor: palette.purpleLight,
      color: palette.purple,
      fontWeight: 700,
      fontSize: '0.8rem',
    },
    codigoMaterial: {
      fontWeight: 700,
      backgroundColor: palette.surfaceAlt,
      color: palette.navy,
      fontFamily: 'monospace',
      fontSize: '0.78rem',
    },
    codigoOC: {
      fontWeight: 800,
      backgroundColor: palette.accentLight,
      color: palette.accentHover,
      borderRadius: '8px',
    },
    statusSuccess: {
      backgroundColor: palette.successLight,
      color: palette.successDeep,
      fontWeight: 700,
      fontSize: '0.75rem',
    },
    statusOkBordered: {
      backgroundColor: palette.successSoft,
      color: palette.successTextDark,
      fontWeight: 700,
      border: `1px solid ${palette.successBorder}`,
      borderRadius: '8px',
    },
    statusWarning: {
      backgroundColor: palette.warningLight,
      color: palette.warningDark,
      fontWeight: 700,
      fontSize: '0.75rem',
    },
    statusObsBordered: {
      backgroundColor: palette.warningLight,
      color: palette.warningDeep,
      fontWeight: 700,
      border: `1px solid ${palette.warningBorder}`,
      borderRadius: '8px',
    },
    statusError: {
      backgroundColor: palette.errorLight,
      color: palette.errorDeep,
      fontWeight: 700,
      fontSize: '0.75rem',
    },
    statusInfo: {
      backgroundColor: palette.accentLight,
      color: palette.accentHover,
      fontWeight: 700,
      fontSize: '0.75rem',
    },
    statusNeutral: {
      backgroundColor: palette.surfaceAlt,
      color: palette.slateLight,
      fontWeight: 700,
      fontSize: '0.75rem',
    },
    chipIcon15: {
      fontSize: '15px !important',
    },
    chipIcon14: {
      fontSize: '14px !important',
    },
    dynamicStockChip: (positive: boolean, variant: 'green' | 'amber' | 'sky' = 'green') => {
      if (!positive) {
        return {
          fontWeight: 700,
          fontSize: '0.76rem',
          backgroundColor: palette.surfaceAlt,
          color: palette.slateLight,
        };
      }
      if (variant === 'amber') {
        return {
          fontWeight: 700,
          fontSize: '0.76rem',
          backgroundColor: palette.warningLight,
          color: palette.warningDark,
        };
      }
      if (variant === 'sky') {
        return {
          fontWeight: 700,
          fontSize: '0.76rem',
          backgroundColor: palette.accentLight,
          color: palette.accentHover,
        };
      }
      return {
        fontWeight: 800,
        fontSize: '0.8rem',
        backgroundColor: palette.successLight,
        color: palette.successDeep,
      };
    },
    stockAvailabilityChip: (hasStock: boolean) => ({
      backgroundColor: hasStock ? palette.accentLight : palette.errorLight,
      color: hasStock ? palette.accentHover : palette.errorDeep,
      fontWeight: 700,
      fontSize: '0.75rem',
    }),
    monedaChip: (moneda?: string) => {
      const isUsd =
        moneda?.toUpperCase().includes('DOLAR') ||
        moneda?.toUpperCase().includes('DÓLAR') ||
        moneda?.toUpperCase().includes('USD');
      return {
        fontWeight: 700,
        fontSize: '0.72rem',
        backgroundColor: isUsd ? palette.successLight : palette.accentLight,
        color: isUsd ? palette.successDeep : palette.accentHover,
      };
    },
    tipoMaterialChip: (isActivo: boolean) => ({
      fontWeight: 700,
      fontSize: '0.72rem',
      backgroundColor: isActivo ? palette.purpleLight : palette.surfaceAlt,
      color: isActivo ? palette.purple : palette.slate,
    }),
    estadoProyectoChip: (estado?: string) => {
      const e = (estado || 'Activo').toLowerCase();
      if (e.includes('finaliz') || e.includes('complet')) {
        return { backgroundColor: palette.accentLight, color: palette.accentHover, fontWeight: 700, fontSize: '0.75rem' };
      }
      if (e.includes('pausa') || e.includes('suspend')) {
        return { backgroundColor: palette.warningLight, color: palette.warningDark, fontWeight: 700, fontSize: '0.75rem' };
      }
      return { backgroundColor: palette.successLight, color: palette.successDeep, fontWeight: 700, fontSize: '0.75rem' };
    },
    entregaLiquidacionChip: (estado: string) => {
      if (estado === 'Despachado') {
        return { backgroundColor: palette.successLight, color: palette.successDeep, fontWeight: 700, fontSize: '0.75rem' };
      }
      if (estado === 'Mayor Metrado') {
        return { backgroundColor: palette.purpleLight, color: palette.purple, fontWeight: 700, fontSize: '0.75rem' };
      }
      return { backgroundColor: palette.warningLight, color: palette.warningDark, fontWeight: 700, fontSize: '0.75rem' };
    },
    mantenimientoEstadoChip: (estado?: string | null) => {
      const e = (estado || 'Programado').toLowerCase();
      if (e.includes('realiz') || e.includes('complet')) {
        return { backgroundColor: palette.successLight, color: palette.successDeep, fontWeight: 700, fontSize: '0.72rem' };
      }
      if (e.includes('cancel') || e.includes('vencid')) {
        return { backgroundColor: palette.errorLight, color: palette.errorDeep, fontWeight: 700, fontSize: '0.72rem' };
      }
      return { backgroundColor: palette.warningLight, color: palette.warningDark, fontWeight: 700, fontSize: '0.72rem' };
    },
  },

  tables: {
    innerContainer: {
      border: `1px solid ${palette.border}`,
      borderRadius: 2,
      boxShadow: 'none',
    },
    innerHead: {
      backgroundColor: palette.surfaceAlt,
    },
    innerHeadCell: {
      fontWeight: 700,
      fontSize: '0.78rem',
      color: palette.navy,
    },
    innerHeadCellPurple: {
      fontWeight: 700,
      fontSize: '0.78rem',
      color: palette.purple,
      width: 140,
    },
    innerHeadCellSky: {
      fontWeight: 700,
      fontSize: '0.78rem',
      color: palette.accent,
      minWidth: 160,
    },
    innerHeadCellWidth: (width: string | number) => ({
      fontWeight: 700,
      fontSize: '0.78rem',
      color: palette.navy,
      width,
    }),
    actionColWidth: {
      width: 40,
    },
    cellBoldNavy: {
      fontWeight: 700,
      color: palette.navy,
      fontSize: '0.88rem',
    },
    cellCodeMono: {
      fontWeight: 700,
      color: palette.navy,
      fontFamily: 'monospace',
      fontSize: '0.85rem',
    },
    cellDescription: {
      fontSize: '0.86rem',
      color: palette.slateDark,
      fontWeight: 500,
    },
    cellSubCaptionTruncated: {
      color: palette.slateLight,
      display: 'block',
      maxWidth: 220,
      textOverflow: 'ellipsis',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
    },
    cellUnit: {
      fontSize: '0.84rem',
      color: palette.slateLight,
    },
    cellMoneyBold: (color = palette.navy) => ({
      fontWeight: 800,
      color,
      fontSize: '0.88rem',
    }),
    cellValueColor: (color = palette.slateDark, fontWeight = 600, fontSize = '0.86rem') => ({
      fontSize,
      fontWeight,
      color,
    }),
    unitInlineSpan: {
      fontSize: '0.75rem',
      color: palette.slateLight,
    },
    greenInlineSpan: {
      color: palette.successDark,
    },
    redInlineSpan: {
      color: palette.errorDark,
    },
    tealInlineSpan: {
      color: palette.tealDark,
    },
    numericInputRight: (width = 110) => ({
      width,
      '& input': {
        textAlign: 'right',
        fontWeight: 700,
        py: 0.8,
        fontSize: '0.84rem',
      },
    }),
    emptyRowCell: {
      py: 7,
    },
    emptyBox: {
      py: 4,
      textAlign: 'center',
    },
    emptyDashedBox: {
      py: 3,
      textAlign: 'center',
      backgroundColor: palette.background,
      borderRadius: 2,
      border: `1px dashed ${palette.borderDashed}`,
    },
    paginationBar: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      px: 2.5,
      py: 1.5,
      backgroundColor: palette.background,
      borderTop: `1px solid ${palette.border}`,
      flexWrap: 'wrap',
      gap: 2,
    },
    paginationLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    },
    paginationText: {
      color: palette.slateLight,
      fontSize: '0.8rem',
      fontWeight: 500,
    },
    paginationSelect: {
      fontSize: '0.8rem',
      height: 30,
      backgroundColor: '#FFFFFF',
      borderRadius: '8px',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: palette.border },
    },
    paginationControls: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
    },
    paginationArrowBtn: {
      border: `1px solid ${palette.border}`,
      borderRadius: '8px',
      backgroundColor: '#FFFFFF',
      width: 30,
      height: 30,
      '&:disabled': { opacity: 0.4, backgroundColor: 'transparent' },
    },
    pageNumberBox: (active: boolean) => ({
      minWidth: 32,
      height: 32,
      px: 1,
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '0.8rem',
      fontWeight: active ? 700 : 500,
      cursor: 'pointer',
      backgroundColor: active ? palette.primary : 'transparent',
      color: active ? '#FFFFFF' : palette.slateLight,
      transition: 'all 0.15s ease',
      '&:hover': {
        backgroundColor: active ? palette.primary : palette.border,
      },
    }),
  },

  cards: {
    kpiCard: {
      border: `1px solid ${palette.border}`,
      borderRadius: 2,
      boxShadow: 'none',
    },
    kpiCardAccentLeft: (borderColor: string) => ({
      ...cardBase,
      p: 2.5,
      borderLeft: `4px solid ${borderColor}`,
    }),
    kpiCardContent: {
      p: '16px !important',
    },
    kpiLabel: {
      color: palette.slateLight,
      fontWeight: 700,
      textTransform: 'uppercase',
    },
    kpiValue: (color = palette.navy) => ({
      fontWeight: 800,
      color,
    }),
    statsCard: (accentColor: string) => ({
      ...cardBase,
      position: 'relative',
      '&:hover': {
        transform: 'translateY(-3px)',
        boxShadow: '0 12px 24px -4px rgba(15, 23, 42, 0.08)',
      },
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '4px',
        background: accentColor,
      },
    }),
    statsCardContent: {
      p: 3,
      '&:last-child': { pb: 3 },
    },
    statsCardTopRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    statsCardLabel: {
      color: palette.slateLight,
      fontWeight: 600,
      fontSize: '0.8rem',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      mb: 1,
    },
    statsCardValue: {
      fontWeight: 800,
      color: palette.navy,
      fontSize: '2rem',
      lineHeight: 1.1,
    },
    statsCardSubtitle: {
      color: palette.slateMuted,
      mt: 1,
      display: 'block',
      fontSize: '0.75rem',
    },
    statsIconBox: (accentColor: string) => ({
      width: 48,
      height: 48,
      borderRadius: '12px',
      backgroundColor: `${accentColor}14`,
      color: accentColor,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      '& .MuiSvgIcon-root': {
        fontSize: 24,
      },
    }),
    loginContainer: {
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0F172A 0%, #003366 50%, #0284C7 100%)',
      p: 2,
      position: 'relative',
      overflow: 'hidden',
    },
    loginDecorTop: {
      position: 'absolute',
      width: 420,
      height: 420,
      borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(56, 189, 248, 0.18) 0%, transparent 70%)',
      top: -120,
      right: -100,
      pointerEvents: 'none',
    },
    loginDecorBottom: {
      position: 'absolute',
      width: 380,
      height: 380,
      borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(2, 132, 199, 0.22) 0%, transparent 70%)',
      bottom: -120,
      left: -100,
      pointerEvents: 'none',
    },
    loginPaper: {
      width: '100%',
      maxWidth: 430,
      p: { xs: 3.5, sm: 5 },
      borderRadius: '24px',
      backgroundColor: 'rgba(255, 255, 255, 0.98)',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
      position: 'relative',
      zIndex: 1,
    },
    loginLogoBox: {
      width: 60,
      height: 60,
      borderRadius: '16px',
      background: 'linear-gradient(135deg, #003366 0%, #0284C7 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      mx: 'auto',
      mb: 2,
      boxShadow: '0 8px 20px rgba(2, 132, 199, 0.35)',
    },
    loginSubmitBtn: {
      ...buttonPrimaryBase,
      py: 1.5,
      fontSize: '0.95rem',
      fontWeight: 700,
      borderRadius: '12px',
      mt: 1,
    },
    moduleCard: (color: string) => ({
      p: 2.5,
      borderRadius: '14px',
      border: `1px solid ${palette.border}`,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 2,
      backgroundColor: '#FFFFFF',
      '&:hover': {
        borderColor: color,
        boxShadow: `0 8px 20px -4px ${color}20`,
        transform: 'translateY(-2px)',
      },
    }),
    moduleIconBox: (bgLight: string, color: string) => ({
      width: 44,
      height: 44,
      borderRadius: '12px',
      backgroundColor: bgLight,
      color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }),
    subModulePaper: {
      borderRadius: '20px',
      border: `1px solid ${palette.border}`,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
    },
    subModuleHeader: (bgLight: string) => ({
      p: 2.5,
      backgroundColor: bgLight,
      borderBottom: `1px solid ${palette.border}`,
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    }),
    subModuleHeaderIcon: (color: string) => ({
      width: 40,
      height: 40,
      borderRadius: '10px',
      backgroundColor: color,
      color: '#FFFFFF',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }),
  },

  typography: {
    h1: {
      fontSize: '1.75rem',
      fontWeight: 800,
      color: palette.navy,
      letterSpacing: '-0.025em',
    },
    h2: {
      fontSize: '1.25rem',
      fontWeight: 700,
      color: palette.slateDark,
      letterSpacing: '-0.015em',
    },
    h5Page: {
      fontSize: '1.4rem',
      fontWeight: 800,
      color: palette.navy,
    },
    body: {
      fontSize: '0.875rem',
      color: palette.slateLight,
    },
    bodyMutedMt: {
      color: palette.slateLight,
      mt: 0.5,
    },
    sectionCaption: (color = palette.accent) => ({
      color,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
    }),
  },

  flex: {
    rowBetween: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    rowBetweenMb15: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      mb: 1.5,
    },
    rowCenterGap05: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
    },
    rowCenterGap08: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.8,
    },
    rowCenterGap1: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
    },
    rowCenterGap15: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    },
    rowCenterGap2: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
    },
    rowEndGap05: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 0.5,
    },
    rowEndMt2: {
      display: 'flex',
      justifyContent: 'flex-end',
      mt: 2,
      px: 1,
    },
    colCenterGap1: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 1,
    },
    colCenterGap2: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 2,
    },
    wrapRowGap05: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.5,
    },
    spacerMb1: { mb: 1 },
    spacerMb15: { mb: 1.5 },
    spacerMb2: { mb: 2 },
    spacerMb3: { mb: 3 },
    spacerMt1: { mt: 1 },
    spacerMt15: { mt: 1.5 },
    spacerMt2: { mt: 2 },
    spacerMt3: { mt: 3 },
    spacerMy1: { my: 1 },
    spacerPt05: { pt: 0.5 },
    spacerPt1: { pt: 1 },
    spacerPy4: { py: 4 },
    flex1: { flex: 1 },
    fullWidthBetween: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '100%',
    },
    centeredBoxMt3: {
      mt: 3,
      textAlign: 'center',
    },
  },

  mantenimientos: {
    formPaper: {
      p: 2.5,
      mb: 3,
      borderRadius: '14px',
      backgroundColor: palette.background,
      border: `1px solid ${palette.border}`,
    },
    formTitle: {
      fontWeight: 700,
      color: palette.navy,
      mb: 2,
      display: 'flex',
      alignItems: 'center',
      gap: 1,
    },
    emptyPaper: {
      p: 4,
      textAlign: 'center',
      borderRadius: '14px',
      backgroundColor: palette.background,
      border: `1px dashed ${palette.borderDashed}`,
    },
    emptyIcon: {
      fontSize: 40,
      color: palette.slateMuted,
      mb: 1,
    },
  },

  registroOrden: {
    igvBox: {
      display: 'flex',
      alignItems: 'center',
      px: 2,
      py: 0.5,
      borderRadius: '10px',
      border: `1px solid ${palette.border}`,
      backgroundColor: palette.background,
    },
    totalsBox: {
      mt: 2.5,
      p: 2.5,
      borderRadius: '14px',
      backgroundColor: palette.navy,
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      alignItems: 'flex-end',
    },
    totalLine: {
      display: 'flex',
      justifyContent: 'space-between',
      width: { xs: '100%', sm: 280 },
    },
    totalDivider: {
      width: { xs: '100%', sm: 280 },
      borderColor: 'rgba(255,255,255,0.15)',
      my: 0.5,
    },
    grandTotalText: {
      fontWeight: 800,
      color: palette.skyBright,
      fontSize: '1.1rem',
    },
  },
};

Object.assign(styles.tables, {
  cellItalicMuted: { color: palette.slateLight, fontStyle: 'italic' },
  pdfFileIcon: { color: '#EF4444', fontSize: '16px !important' },
  imageFileIcon: { color: '#0EA5E9', fontSize: '16px !important' },
  openInNewSmallIcon: { fontSize: '14px !important' },
  actionDeleteMutedBtn: { color: palette.slateLight, '&:hover': { color: '#EF4444' } },
  icon18: { fontSize: 18 },
  cellCodeNavy: { fontWeight: 700, color: palette.navy, fontSize: '0.86rem' },
  cellDescSlate: { fontSize: '0.86rem', color: palette.slateDark, fontWeight: 500 },
  cellUnitMuted: { fontSize: '0.84rem', color: palette.slateLight },
  cellNumberSlate: { fontSize: '0.86rem', fontWeight: 600, color: '#334155' },
  cellNumberNavyBold: { fontSize: '0.86rem', fontWeight: 700, color: palette.navy },
  cellNumberSkyBold: { fontSize: '0.86rem', fontWeight: 700, color: '#0284C7' },
  cellNumberPorEntregar: (active: boolean) => ({ fontSize: '0.86rem', fontWeight: 600, color: active ? '#D97706' : '#64748B' }),
  cellNumberPurple: { fontSize: '0.86rem', fontWeight: 600, color: '#7E22CE' },
  warehouseSmallIcon: { fontSize: '15px !important' },
  cellDateSlate: { fontSize: '0.84rem', color: palette.slateDark },
  cellCountMuted: { fontSize: '0.84rem', fontWeight: 600, color: palette.slateLight },
});

Object.assign(styles.components, {
  buttonFileCell: {
    textTransform: 'none',
    fontSize: '0.75rem',
    fontWeight: 600,
    py: 0.3,
    px: 1,
    borderRadius: '8px',
    borderColor: 'rgba(15, 23, 42, 0.15)',
    color: palette.slateDark,
    '&:hover': { backgroundColor: '#F8FAFC', borderColor: 'rgba(15, 23, 42, 0.3)' },
  },
  buttonUploadTrigger: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    borderColor: 'rgba(15, 23, 42, 0.2)',
    color: palette.navy,
    '&:hover': { backgroundColor: '#F8FAFC' },
  },
  buttonTextPurple: { textTransform: 'none', color: '#7E22CE', fontWeight: 600 },
  buttonAddOutlinePill: {
    borderRadius: '24px',
    borderColor: '#0284C7',
    color: '#0284C7',
    textTransform: 'none',
    fontWeight: 600,
    px: 3,
    py: 0.8,
    '&:hover': {
      borderColor: '#0369A1',
      backgroundColor: 'rgba(2, 132, 199, 0.06)',
    },
  },
  buttonPrimaryPurple: {
    ...buttonPrimaryBase,
    backgroundColor: '#7E22CE',
    '&:hover': { backgroundColor: '#6B21A8' },
  },
});

Object.assign(styles.flex, {
  wrapChipContainer: { maxWidth: 280, py: 0.5 },
  spacerMb25: { mb: 2.5 },
  centerRowPt1: { display: 'flex', justifyContent: 'center', pt: 1 },
});

Object.assign(styles.dialogs, {
  paperRounded22P24: { borderRadius: '22px', padding: '24px', maxHeight: '90vh' },
  titleClean: { fontSize: '1.35rem', fontWeight: 700, color: palette.navy, px: 0, pt: 0, pb: 2 },
  contentFlushScroll: { px: 0, py: 1, overflowY: 'auto' },
  sectionTitleLarge: { fontWeight: 700, color: '#004080', fontSize: '1rem' },
  caracteristicaCard: {
    p: 2,
    borderRadius: '16px',
    border: '1px solid rgba(15, 23, 42, 0.08)',
    backgroundColor: '#FAFAFD',
  },
  actionsCleanBorderTop: { px: 0, pb: 0, pt: 3, borderTop: '1px solid rgba(15, 23, 42, 0.08)' },
});

Object.assign(styles.typography, {
  captionBlockMb15: { color: palette.slateLight, display: 'block', mb: 1.5 },
  mutedCaptionMedium: { color: palette.slateLight, fontWeight: 500 },
  mutedCaptionBold: { fontWeight: 700, color: palette.slateLight },
  kpiLabelMuted: { color: palette.slateLight, fontWeight: 700 },
  kpiValNavy: { fontWeight: 800, color: palette.navy },
  kpiValSky: { fontWeight: 800, color: '#0284C7' },
  kpiValAmber: { fontWeight: 800, color: '#D97706' },
  kpiValPurple: { fontWeight: 800, color: '#7E22CE' },
  kpiValGreen: { fontWeight: 800, color: '#16A34A' },
});

Object.assign(styles.chips, {
  fileSelected: { fontWeight: 600, maxWidth: 300 },
  stockPositiveChip: (positive: boolean) => ({
    fontWeight: 800,
    fontSize: '0.8rem',
    backgroundColor: positive ? '#DCFCE7' : '#F1F5F9',
    color: positive ? '#15803D' : '#64748B',
  }),
  almacenDestino: { backgroundColor: '#F3E8FF', color: '#7E22CE', fontWeight: 700, fontSize: '0.8rem' },
  transitoPositiveChip: (positive: boolean) => ({
    fontWeight: 700,
    fontSize: '0.76rem',
    backgroundColor: positive ? '#FEF3C7' : '#F1F5F9',
    color: positive ? '#D97706' : '#64748B',
  }),
  stockPositiveSmallChip: (positive: boolean) => ({
    fontWeight: 700,
    fontSize: '0.76rem',
    backgroundColor: positive ? '#DCFCE7' : '#F1F5F9',
    color: positive ? '#15803D' : '#64748B',
  }),
});

Object.assign(styles.cards, {
  kpiReportCard: { border: '1px solid #E2E8F0', borderRadius: 2, boxShadow: 'none' },
  kpiReportCardContent: { p: '16px !important' },
});

styles.inline = {
  s1: { margin: 0, padding: 0 },
  s2: { borderRadius: '20px', p: 1 },
  s3: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#F8FAFC',
          borderBottom: '1px solid #E2E8F0',
          py: 2,
          px: 3
        },
  s4: { display: 'flex', alignItems: 'center', gap: 1.5 },
  s5: { color: '#D97706' },
  s6: { fontWeight: 800, color: styles.palette.navy },
  s7: { color: styles.palette.slateLight },
  s8: { p: 3 },
  s9: { mb: 2.5, borderRadius: '12px' },
  s10: {
            p: 2.5,
            mb: 3,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '16px'
          },
  s11: { fontWeight: 700, color: styles.palette.navy, mb: 1.5 },
  s12: { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 },
  s13: { display: 'flex', justifyContent: 'flex-end' },
  s14: {
                  ...styles.components.buttonPrimary,
                  backgroundColor: '#D97706',
                  '&:hover': { backgroundColor: '#B45309' },
                  px: 2.5
                },
  s15: { mb: 2.5 },
  s16: { mb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  s17: { fontWeight: 700, color: styles.palette.navy },
  s18: { display: 'flex', justifyContent: 'center', py: 4 },
  s19: { py: 4, textAlign: 'center' },
  s20: { border: '1px solid #E2E8F0', borderRadius: '12px', boxShadow: 'none' },
  s21: { backgroundColor: '#F1F5F9' },
  s22: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '20%' },
  s23: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '22%' },
  s24: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '48%' },
  s25: { width: '10%' },
  s26: { fontWeight: 600, fontSize: '0.82rem', color: styles.palette.slateDark },
  fn27: (styleChip: any): any => ({
                            backgroundColor: styleChip.bg,
                            color: styleChip.color,
                            border: `1px solid ${styleChip.border}`,
                            fontWeight: 700,
                            fontSize: '0.74rem'
                          }),
  s28: { fontSize: '0.82rem', color: styles.palette.slateDark },
  s29: { color: '#EF4444' },
  s30: { p: 2, backgroundColor: '#F8FAFC', borderTop: '1px solid #E2E8F0' },
  s31: { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', p: 3 },
  s32: {
          p: 5,
          maxWidth: 600,
          width: '100%',
          borderRadius: '24px',
          textAlign: 'center',
          backgroundColor: '#FFFFFF',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)'
        },
  s33: {
            width: 72,
            height: 72,
            borderRadius: '50%',
            backgroundColor: '#FEE2E2',
            color: '#DC2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px'
          },
  s34: { fontSize: 38 },
  s35: { fontWeight: 700, color: styles.palette.slateDark, mb: 1 },
  s36: { color: styles.palette.slateLight, mb: 3 },
  s37: { backgroundColor: '#F8FAFC', p: 2.5, borderRadius: '16px', mb: 4, textAlign: 'left' },
  s38: { color: styles.palette.slateLight, display: 'block', mb: 1, fontWeight: 600 },
  s39: { fontWeight: 600, color: styles.palette.slateDark, mb: 1.5 },
  s40: { display: 'flex', justifyContent: 'center' },
  s41: { minHeight: '100vh', backgroundColor: '#F6F8FB' },
  s42: {
        ...styles.layout.sidebar,
        width: 290,
        height: '100vh',
        position: 'sticky',
        top: 0,
        alignSelf: 'flex-start',
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        '&::-webkit-scrollbar': { width: '5px' },
        '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '4px' }
      },
  s43: {
          p: 2.5,
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          cursor: 'pointer'
        },
  s44: {
            width: 40,
            height: 40,
            borderRadius: '10px',
            backgroundColor: '#FF6600',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            boxShadow: '0 4px 10px rgba(255,102,0,0.3)',
            flexShrink: 0
          },
  s45: { fontSize: 24 },
  s46: { fontSize: '0.82rem', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.15, letterSpacing: '0.2px' },
  s47: { fontSize: '0.74rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)', lineHeight: 1.15 },
  s48: { flexGrow: 1, py: 1.5 },
  s49: { textDecoration: 'none' },
  fn50: (isActive: any): any => ({
              ...styles.layout.navItem,
              py: 1,
              ...(isActive('/') ? styles.layout.navItemActive : {})
            }),
  s51: { fontSize: 20 },
  fn52: (isActive: any): any => ({ fontSize: '0.9rem', fontWeight: isActive('/') ? 700 : 500 }),
  s53: { px: 2.5, pt: 2, pb: 0.8 },
  s54: {
              fontSize: '0.72rem',
              fontWeight: 800,
              color: 'rgba(255,255,255,0.5)',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            },
  fn55: (isActive: any): any => ({
              ...styles.layout.navItem,
              py: 1,
              ...(isActive('/proveedores') ? styles.layout.navItemActive : {})
            }),
  fn56: (isActive: any): any => ({ fontSize: '0.88rem', fontWeight: isActive('/proveedores') ? 700 : 500 }),
  fn57: (isActive: any): any => ({
              ...styles.layout.navItem,
              py: 1,
              ...(isActive('/materiales') ? styles.layout.navItemActive : {})
            }),
  fn58: (isActive: any): any => ({ fontSize: '0.88rem', fontWeight: isActive('/materiales') ? 700 : 500 }),
  fn59: (isActive: any): any => ({
              ...styles.layout.navItem,
              py: 1,
              ...(isActive('/activos') ? styles.layout.navItemActive : {})
            }),
  fn60: (isActive: any): any => ({ fontSize: '0.88rem', fontWeight: isActive('/activos') ? 700 : 500 }),
  s61: { px: 2.5, pt: 2.5, pb: 0.8 },
  fn62: (isActive: any): any => ({
              ...styles.layout.navItem,
              py: 1,
              ...(isActive('/proyectos') ? styles.layout.navItemActive : {})
            }),
  fn63: (isActive: any): any => ({ fontSize: '0.88rem', fontWeight: isActive('/proyectos') ? 700 : 500 }),
  s64: { mt: 1, mx: 1.5, p: 1.2, backgroundColor: 'rgba(0, 0, 0, 0.2)', borderRadius: '12px' },
  fn65: (isActive: any, activeProjectId: any): any => ({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                p: 1,
                mb: 1,
                borderRadius: '8px',
                cursor: 'pointer',
                backgroundColor: isActive(`/proyectos/${activeProjectId}`) ? 'rgba(255,102,0,0.2)' : 'rgba(255,255,255,0.06)',
                border: isActive(`/proyectos/${activeProjectId}`) ? '1px solid #FF6600' : '1px solid transparent',
                '&:hover': { backgroundColor: 'rgba(255,255,255,0.12)' }
              }),
  s66: { display: 'flex', alignItems: 'center', gap: 1, overflow: 'hidden' },
  s67: { fontSize: 18, color: '#FF6600' },
  s68: { fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' },
  s69: { mb: 1 },
  s70: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1,
                    py: 0.6,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    color: '#C084FC',
                    '&:hover': { backgroundColor: 'rgba(255,255,255,0.05)' }
                  },
  s71: { display: 'flex', alignItems: 'center', gap: 1 },
  s72: { width: 8, height: 8, borderRadius: '50%', backgroundColor: '#C084FC' },
  s73: { fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase' },
  s74: { fontSize: 16 },
  s75: { pl: 1.5, pt: 0.5, display: 'flex', flexDirection: 'column', gap: 0.3 },
  fn76: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/materiales/contractuales`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  s77: { fontSize: '0.8rem' },
  fn78: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/activos`) || isActive(`/proyectos/${activeProjectId}/administrativo/materiales/activos`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  fn79: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/cotizaciones`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  fn80: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/ordenes`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  fn81: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/facturas`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  fn82: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/pagos`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  fn83: (isActive: any, activeProjectId: any): any => ({
                      ...styles.layout.navItem,
                      py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                      ...(isActive(`/proyectos/${activeProjectId}/administrativo/liquidacion`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                    }),
  s84: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1,
                    py: 0.6,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    color: '#38BDF8',
                    '&:hover': { backgroundColor: 'rgba(255,255,255,0.05)' }
                  },
  s85: { width: 8, height: 8, borderRadius: '50%', backgroundColor: '#38BDF8' },
  fn86: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/lima/guias-proveedores`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  fn87: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/lima/guias-internas`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  fn88: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/lima/reportes`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  s89: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1,
                    py: 0.6,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    color: '#4ADE80',
                    '&:hover': { backgroundColor: 'rgba(255,255,255,0.05)' }
                  },
  s90: { width: 8, height: 8, borderRadius: '50%', backgroundColor: '#4ADE80' },
  fn91: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/obra/transito`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  fn92: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/obra/ingresos`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  fn93: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/obra/salidas`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  fn94: (isActive: any, activeProjectId: any): any => ({
                        ...styles.layout.navItem,
                        py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
                        ...(isActive(`/proyectos/${activeProjectId}/logistico/obra/reportes`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
                      }),
  s95: { p: 2, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  s96: { overflow: 'hidden', mr: 1 },
  s97: { fontSize: '0.8rem', fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  s98: { color: 'rgba(255,255,255,0.7)', '&:hover': { color: '#EF4444', backgroundColor: 'rgba(239,68,68,0.1)' } },
  s99: { display: 'none' },
  s100: { my: 1 },
  s101: { color: 'text.secondary', fontWeight: 600 },
  s102: { my: 0.5, borderStyle: 'dashed' },
  s103: { fontWeight: 700, color: '#334155' },
  s104: { fontWeight: 500, color: '#64748B', marginLeft: 8 },
  s105: { '&:hover': { backgroundColor: '#fee2e2' } },
  s106: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' },
  s107: {
                                    backgroundColor: '#F3E8FF',
                                    color: '#7E22CE',
                                    fontWeight: 700,
                                    fontSize: '0.68rem',
                                    height: 20,
                                    ml: 1
                                  },
  s108: {
                                backgroundColor: '#F3E8FF',
                                color: '#7E22CE',
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                height: 22
                              },
  s109: { position: 'relative', my: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  s110: { width: '100%', position: 'absolute', zIndex: 0 },
  s111: {
                    zIndex: 1,
                    backgroundColor: '#ffffff',
                    borderRadius: '20px',
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    px: 2.5,
                    py: 0.5,
                    borderColor: '#cbd5e1',
                    color: '#1d4ed8',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    '&:hover': {
                      backgroundColor: '#f1f5f9',
                      borderColor: '#94a3b8'
                    }
                  },
  s112: { borderRadius: '16px', padding: '8px' },
  s113: { ...styles.typography.h2, pb: 1 },
  s114: { px: 3, pb: 2 },
  s115: { '&:last-child td, &:last-child th': { border: 0 } },
  s116: { color: styles.palette.navy },
  s117: { color: styles.palette.error },
  s118: { py: 3, color: styles.palette.slateLight },
  s119: { ...styles.typography.h2, px: 0, pt: 0, pb: 2 },
  s120: { px: 0, py: 2 },
  s121: { display: 'flex', flexDirection: 'column', gap: 2 },
  s122: { px: 0, pb: 0, pt: 2 },
  s123: { ...styles.components.input, width: '100%', maxWidth: '400px' },
  s124: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  s125: { color: styles.palette.orange },
  s126: { fontWeight: 700, color: styles.palette.navy, fontSize: '0.88rem' },
  s127: { fontWeight: 700, fontSize: '0.84rem', color: '#7E22CE', fontFamily: 'monospace' },
  s128: { color: styles.palette.slateDark, display: 'block' },
  s129: { color: styles.palette.slateLight, fontStyle: 'italic' },
  s130: { fontSize: '14px !important' },
  s131: { backgroundColor: '#F3E8FF', color: '#7E22CE', fontWeight: 600, fontSize: '0.75rem' },
  s132: { backgroundColor: '#F1F5F9', color: '#475569', fontWeight: 600, fontSize: '0.75rem' },
  s133: { color: '#EAB308' },
  s134: { color: '#7E22CE', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' },
  s135: { color: styles.palette.slateLight, mt: 0.5 },
  s136: {
            ...styles.components.buttonPrimary,
            backgroundColor: '#7E22CE',
            '&:hover': { backgroundColor: '#6B21A8' }
          },
  s137: { borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.08)', mb: 3, p: 0.5 },
  s138: {
            '& .MuiTabs-indicator': { backgroundColor: '#7E22CE', height: 3 },
            '& .MuiTab-root': { fontWeight: 600, textTransform: 'none', fontSize: '0.92rem' },
            '& .Mui-selected': { color: '#7E22CE !important' }
          },
  s139: { mb: 3 },
  s140: { borderRadius: '14px', border: '1px solid rgba(15, 23, 42, 0.08)' },
  s141: { p: 2 },
  s142: { color: styles.palette.slateLight, fontWeight: 600 },
  s143: { fontWeight: 800, color: styles.palette.slateDark, mt: 0.5 },
  s144: { color: '#7E22CE', fontWeight: 600 },
  s145: { fontWeight: 800, color: '#7E22CE', mt: 0.5 },
  s146: { color: '#0EA5E9', fontWeight: 600 },
  s147: { fontWeight: 800, color: '#0EA5E9', mt: 0.5 },
  s148: {
              p: 2.5,
              borderRadius: '16px',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              mb: 3,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2
            },
  s149: { minWidth: 280, flexGrow: 1, maxWidth: 500 },
  s150: {
                    borderColor: '#7E22CE',
                    color: '#7E22CE',
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: '10px',
                    '&:hover': { borderColor: '#6B21A8', backgroundColor: 'rgba(126, 34, 206, 0.04)' }
                  },
  s151: { mr: 1, color: '#D97706' },
  s152: { mr: 1, color: styles.palette.navy },
  s153: { mr: 1, color: '#7E22CE' },
  s154: { color: 'error.main' },
  s155: { mr: 1 },
  s156: { pt: '16px !important' },
  s157: { color: styles.palette.slateLight, mb: 2 },
  s158: { textTransform: 'none' },
  s159: { color: '#FF6600', fontWeight: 800, letterSpacing: '1px' },
  s160: { mb: 4 },
  s161: { color: '#0284C7' },
  s162: { color: '#10B981' },
  s163: { color: '#FF6600' },
  s164: {
              p: 3.5,
              borderRadius: '22px',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            },
  s165: { display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 },
  s166: {
                    width: 44,
                    height: 44,
                    borderRadius: '12px',
                    backgroundColor: 'rgba(0, 51, 102, 0.08)',
                    color: styles.palette.navy,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  },
  s167: { fontWeight: 700, color: styles.palette.slateDark },
  s168: { justifyContent: 'space-between', borderRadius: '12px', py: 1.2, textTransform: 'none', color: styles.palette.slateDark, borderColor: 'rgba(15,23,42,0.12)' },
  s169: { fontSize: 18 },
  s170: {
              p: 3.5,
              borderRadius: '22px',
              border: '2px solid #FED7AA',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 4px 12px rgba(255, 102, 0, 0.08)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            },
  s171: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 },
  s172: {
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      backgroundColor: 'rgba(255, 102, 0, 0.1)',
                      color: '#FF6600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    },
  s173: {
                ...styles.components.buttonPrimary,
                backgroundColor: '#FF6600',
                '&:hover': { backgroundColor: '#EA580C' }
              },
  s174: { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: styles.palette.navy },
  s175: { ...styles.components.card, width: '100%', maxWidth: '400px' },
  s176: { mb: 3, textAlign: 'center', fontWeight: 700, color: styles.palette.navy },
  s177: { mb: 2 },
  s178: { ...styles.components.buttonPrimary, mt: 3 },
  s179: { color: styles.palette.slateLight, fontWeight: 700, textTransform: 'uppercase' },
  s180: { mb: 2, p: 2, backgroundColor: '#FFF7ED', border: '1px solid #FFEDD5', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  s181: { fontWeight: 700, color: '#C2410C' },
  s182: { color: '#9A3412' },
  s183: { backgroundColor: '#FF6600', color: '#fff', textTransform: 'none', fontWeight: 600, '&:hover': { backgroundColor: '#EA580C' } },
  s184: { fontSize: '0.85rem', color: styles.palette.slateLight, fontWeight: 600 },
  s185: { fontSize: '0.9rem', color: styles.palette.slateLight, mt: 0.5 },
  s186: {
                borderRadius: '20px',
                border: '1px solid rgba(15, 23, 42, 0.08)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 12px 24px rgba(0, 0, 0, 0.08)',
                  borderColor: styles.palette.navy
                }
              },
  s187: { flexGrow: 1, p: 3 },
  s188: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 },
  s189: {
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      backgroundColor: 'rgba(0, 51, 102, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: styles.palette.navy
                    },
  s190: {
                      backgroundColor: '#ECFDF5',
                      color: '#059669',
                      fontWeight: 600,
                      fontSize: '0.72rem'
                    },
  s191: { fontWeight: 700, color: styles.palette.slateDark, mb: 0.5, lineHeight: 1.3 },
  s192: { color: styles.palette.slateLight, fontWeight: 600, display: 'block', mb: 2 },
  s193: { fontSize: 16, color: styles.palette.slateLight },
  s194: { color: styles.palette.slateLight, fontSize: '0.82rem' },
  s195: { p: 3, pt: 0 },
  s196: {
                    ...styles.components.buttonPrimary,
                    backgroundColor: styles.palette.navy,
                    '&:hover': { backgroundColor: styles.palette.activeNavy }
                  },
  s197: { display: 'flex', alignItems: 'center', gap: 1, mb: 1 },
  s198: { color: styles.palette.slateLight, textTransform: 'none', fontWeight: 600 },
  s199: { color: '#7E22CE', fontWeight: 700, textTransform: 'uppercase' },
  s200: { mr: 1, color: '#EAB308' },
  s201: { fontWeight: 800, color: '#7E22CE', fontFamily: 'monospace', fontSize: '0.88rem' },
  s202: { fontSize: '0.88rem', fontWeight: 700, color: styles.palette.navy },
  s203: {
                backgroundColor: '#EFF6FF',
                color: '#1D4ED8',
                fontWeight: 700,
                fontSize: '0.74rem',
                mb: 0.5
              },
  s204: { color: styles.palette.slateDark, display: 'block', maxWidth: 280, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' },
  s205: { fontSize: '0.82rem', color: styles.palette.slateDark, maxWidth: 200, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' },
  s206: { fontSize: '16px !important', color: '#0284C7' },
  s207: { textTransform: 'none', fontSize: '0.75rem', fontWeight: 600, py: 0.2, px: 1, borderRadius: '8px' },
  s208: { fontSize: '16px !important', color: '#EF4444' },
  s209: { fontSize: '12px !important' },
  s210: { fontSize: '0.8rem', color: styles.palette.slateLight },
  s211: { pb: 6 },
  s212: { ...styles.components.buttonSecondary, borderRadius: '10px' },
  s213: { borderRadius: '16px', border: '1px solid rgba(15, 23, 42, 0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' },
  s214: { p: 2.5 },
  s215: { fontWeight: 800, color: styles.palette.navy, mt: 0.5 },
  s216: { color: '#0284C7', fontWeight: 700, textTransform: 'uppercase' },
  s217: { fontWeight: 800, color: '#0284C7', mt: 0.5 },
  s218: { mr: 1, color: '#0284C7' },
  s219: { borderRadius: '20px' },
  s220: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
              py: 2
            },
  s221: { color: '#7E22CE', fontSize: 28 },
  s222: { p: 2, backgroundColor: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0' },
  s223: { color: styles.palette.slateDark, mt: 0.5 },
  s224: { mt: 1 },
  s225: { textTransform: 'none', borderRadius: '8px' },
  s226: { fontSize: 14 },
  s227: { color: styles.palette.slateLight, fontStyle: 'italic', pt: 0.5 },
  s228: { fontWeight: 800, color: styles.palette.navy, mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.5px' },
  s229: { border: '1px solid #E2E8F0', borderRadius: '14px', boxShadow: 'none' },
  s230: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy },
  s231: { display: 'flex', alignItems: 'center', gap: 0.8 },
  s232: { fontWeight: 700, fontFamily: 'monospace', fontSize: '0.84rem', color: styles.palette.navy },
  s233: {
                                        backgroundColor: '#F3E8FF',
                                        color: '#7E22CE',
                                        fontWeight: 700,
                                        fontSize: '0.65rem',
                                        height: 18,
                                        borderRadius: '4px'
                                      },
  s234: { maxWidth: 220 },
  s235: { py: 0.5 },
  s236: {
                                          fontSize: '0.68rem',
                                          height: 20,
                                          backgroundColor: '#F3E8FF',
                                          color: '#7E22CE',
                                          fontWeight: 600,
                                          borderRadius: '6px'
                                        },
  s237: { fontWeight: 800, color: '#0284C7', fontSize: '0.86rem' },
  s238: { fontSize: '0.72rem', color: styles.palette.slateLight },
  s239: { fontSize: '0.84rem', color: styles.palette.slateDark },
  s240: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 },
  s241: { fontSize: 16, color: '#059669' },
  s242: { fontSize: 16, color: '#DC2626' },
  fn243: (isPositive: any): any => ({ fontWeight: 700, fontSize: '0.82rem', color: isPositive ? '#059669' : '#DC2626' }),
  fn244: (isPositive: any): any => ({ fontWeight: 800, fontSize: '0.84rem', color: isPositive ? '#047857' : '#B91C1C' }),
  s245: { borderRadius: '22px', maxHeight: '92vh' },
  s246: { backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', py: 2 },
  s247: { p: 3, overflowY: 'auto' },
  s248: { fontWeight: 800, color: styles.palette.navy, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 1.5 },
  s249: { mt: 2 },
  s250: { fontWeight: 800, color: styles.palette.navy, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 1 },
  s251: { color: styles.palette.slateLight, display: 'block', mb: 1.5 },
  s252: { flex: 1, p: 2, border: '1px dashed #CBD5E1', borderRadius: '12px', textAlign: 'center' },
  s253: { display: 'block', mt: 1, color: '#16A34A', fontWeight: 600 },
  s254: { display: 'block', mt: 1, color: styles.palette.slateLight },
  s255: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 },
  s256: { fontWeight: 800, color: styles.palette.navy, textTransform: 'uppercase', letterSpacing: '0.5px' },
  s257: { textTransform: 'none', borderRadius: '8px', fontWeight: 600, color: '#7E22CE', borderColor: '#7E22CE' },
  s258: {
                            p: 2,
                            borderRadius: '14px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#F8FAFC'
                          },
  s259: { color: styles.palette.slateLight, '&:hover': { color: '#EF4444' } },
  s260: {
                                              backgroundColor: '#F3E8FF',
                                              color: '#7E22CE',
                                              fontWeight: 700,
                                              fontSize: '0.62rem',
                                              height: 18,
                                              ml: 1
                                            },
  s261: { mt: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  s262: { textTransform: 'none', color: '#7E22CE', fontWeight: 600, fontSize: '0.8rem', p: 0 },
  s263: { fontSize: '0.68rem', height: 20, backgroundColor: '#EDE9FE', color: '#6D28D9' },
  s264: { fontSize: '0.68rem', height: 20 },
  s265: { p: 2.5, backgroundColor: '#F8FAFC', borderTop: '1px solid #E2E8F0' },
  s266: { borderRadius: '18px' },
  s267: { display: 'flex', gap: 1.5, alignItems: 'center' },
  s268: { flex: 1 },
  s269: { pt: 1 },
  s270: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2 },
  s271: { fontWeight: 700 },
  s272: { p: 2, textAlign: 'center' },
  s273: { maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain', borderRadius: '12px' },
  s274: { fontSize: '0.85rem', color: styles.palette.slateDark, fontWeight: 500 },
  s275: { fontSize: '0.85rem', fontWeight: 600, color: '#0F172A' },
  s276: { color: styles.palette.slateLight, display: 'block' },
  s277: { color: styles.palette.slateDark, maxWidth: 220, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' },
  s278: { fontWeight: 600, fontSize: '0.75rem' },
  s279: { fontSize: '0.88rem', fontWeight: 700, color: '#0284C7' },
  s280: { fontSize: 15 },
  s281: {
              backgroundColor: '#DEF7EC',
              color: '#03543F',
              fontWeight: 700,
              border: '1px solid #BCF0DA',
              borderRadius: '8px'
            },
  s282: {
              backgroundColor: '#FEF3C7',
              color: '#92400E',
              fontWeight: 700,
              border: '1px solid #FDE68A',
              borderRadius: '8px'
            },
  s283: {
              backgroundColor: '#E0F2FE',
              color: '#0369A1',
              fontWeight: 700,
              border: '1px solid #BAE6FD',
              borderRadius: '8px'
            },
  s284: {
              backgroundColor: '#F1F5F9',
              color: '#475569',
              fontWeight: 700,
              border: '1px solid #CBD5E1',
              borderRadius: '8px'
            },
  s285: { display: 'flex', gap: 1.5 },
  s286: { mb: 3, borderRadius: '12px' },
  s287: { display: 'flex', justifyContent: 'center', py: 8 },
  s288: { color: '#7E22CE' },
  s289: {
                  color: styles.palette.slateLight,
                  '&:hover': { color: styles.palette.navy, backgroundColor: 'rgba(126, 34, 206, 0.08)' }
                },
  s290: {
              borderRadius: '14px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              minWidth: 200,
              py: 0.5
            },
  s291: { py: 1.2 },
  s292: { mr: 1.5, color: '#10B981' },
  s293: { fontWeight: 600 },
  fn294: (selectedRow: any): any => ({ mr: 1.5, color: selectedRow?.Estado_Factura ? '#92400E' : '#0369A1' }),
  s295: { my: 0.5 },
  s296: { mr: 1.5, color: styles.palette.navy },
  s297: { py: 1.2, color: 'error.main' },
  s298: { mr: 1.5 },
  s299: { fontWeight: 800, color: styles.palette.navy, pb: 1 },
  s300: { border: '2px dashed #CBD5E1', borderRadius: '12px', p: 2.5, textAlign: 'center' },
  s301: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 },
  s302: { fontSize: 36, color: '#10B981' },
  s303: { fontWeight: 600, color: styles.palette.navy, wordBreak: 'break-all' },
  s304: { textTransform: 'none', fontSize: '0.75rem' },
  s305: { fontSize: 36, color: '#94A3B8', mb: 0.5 },
  s306: { fontWeight: 600, color: styles.palette.navy },
  s307: { px: 3, pb: 2.5, pt: 1.5 },
  s308: { fontWeight: 600, fontSize: '0.86rem', color: styles.palette.slateDark },
  s309: {
            fontWeight: 700,
            fontSize: '0.75rem',
            backgroundColor: '#F1F5F9',
            color: '#334155'
          },
  s310: { fontWeight: 700, color: styles.palette.navy, fontSize: '0.86rem' },
  s311: { fontWeight: 600, color: '#16A34A', fontSize: '0.86rem' },
  fn312: (val: any): any => ({ fontWeight: 600, color: val > 0 ? '#D97706' : '#64748B', fontSize: '0.86rem' }),
  s313: { fontWeight: 600, color: styles.palette.slateDark, fontSize: '0.86rem' },
  s314: { fontSize: '0.82rem', color: styles.palette.slateLight, fontWeight: 600 },
  s315: {
              fontSize: '0.82rem',
              color: styles.palette.slateLight,
              maxWidth: 160,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            },
  s316: { fontWeight: 700, color: '#0284C7', fontSize: '0.86rem' },
  s317: { backgroundColor: '#DCFCE7', color: '#15803D', fontWeight: 700, fontSize: '0.75rem' },
  s318: { backgroundColor: '#F3E8FF', color: '#7E22CE', fontWeight: 700, fontSize: '0.75rem' },
  s319: { backgroundColor: '#FEF3C7', color: '#D97706', fontWeight: 700, fontSize: '0.75rem' },
  fn320: (val: any): any => ({ fontWeight: 700, color: val > 0 ? '#DC2626' : '#16A34A', fontSize: '0.86rem' }),
  s321: { backgroundColor: '#FEE2E2', color: '#B91C1C', fontWeight: 700, fontSize: '0.75rem' },
  s322: { textTransform: 'none', color: styles.palette.slateLight },
  s323: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 },
  s324: { fontSize: '1.4rem', fontWeight: 800, color: styles.palette.navy },
  s325: { border: '1px solid #E2E8F0', borderRadius: 2, boxShadow: 'none' },
  s326: { p: '16px !important' },
  s327: { color: styles.palette.navy, fontSize: 20 },
  s328: { color: styles.palette.slateLight, fontWeight: 700 },
  s329: { color: '#16A34A', fontSize: 20 },
  s330: { fontWeight: 800, color: '#16A34A' },
  s331: { color: '#D97706', fontSize: 20 },
  s332: { fontWeight: 800, color: '#D97706' },
  s333: { color: '#6366F1', fontSize: 20 },
  s334: { fontWeight: 800, color: '#6366F1' },
  s335: { color: '#0284C7', fontSize: 20 },
  s336: { fontWeight: 800, color: '#0284C7' },
  fn337: (totals: any): any => ({ color: totals.totalPorPagar > 0 ? '#DC2626' : '#16A34A', fontSize: 20 }),
  fn338: (totals: any): any => ({ fontWeight: 800, color: totals.totalPorPagar > 0 ? '#DC2626' : '#16A34A' }),
  s339: { fontSize: '0.88rem', gap: 1.5 },
  s340: { borderRadius: 2 },
  s341: { fontWeight: 600, fontSize: '0.8rem', color: styles.palette.slateDark },
  s342: { fontWeight: 600, fontSize: '0.82rem' },
  s343: { fontWeight: 700, color: '#16A34A', fontSize: '0.82rem' },
  fn344: (item: any): any => ({ fontWeight: 600, color: item.Cantidad_Por_Atender > 0 ? '#D97706' : '#64748B', fontSize: '0.82rem' }),
  s345: { backgroundColor: '#DCFCE7', color: '#15803D', fontWeight: 700, fontSize: '0.72rem' },
  s346: { backgroundColor: '#F3E8FF', color: '#7E22CE', fontWeight: 700, fontSize: '0.72rem' },
  s347: { backgroundColor: '#FEF3C7', color: '#D97706', fontWeight: 700, fontSize: '0.72rem' },
  s348: { fontWeight: 700, color: styles.palette.navy, fontSize: '0.85rem' },
  s349: { fontWeight: 600, color: styles.palette.slateDark, fontSize: '0.88rem' },
  fn350: (row: any): any => ({
            backgroundColor: row.Material?.Tipo === 'Contractual' ? '#EDE9FE' : '#F1F5F9',
            color: row.Material?.Tipo === 'Contractual' ? '#6D28D9' : '#475569',
            fontWeight: 700,
            fontSize: '0.75rem'
          }),
  s351: { fontWeight: 600, fontSize: '0.85rem' },
  s352: { fontWeight: 700, color: '#6B21A8', fontSize: '0.88rem' },
  s353: { maxWidth: 300, py: 0.5 },
  s354: {
                  fontSize: '0.72rem',
                  height: 22,
                  backgroundColor: '#F3E8FF',
                  color: '#7E22CE',
                  fontWeight: 600,
                  borderRadius: '6px'
                },
  s355: {
              borderRadius: '22px',
              padding: '24px',
              maxHeight: '90vh'
            },
  s356: { px: 0, py: 1, overflowY: 'auto' },
  s357: { fontWeight: 700, color: styles.palette.navy, mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.5px' },
  s358: { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 },
  s359: { p: 2, backgroundColor: '#F3E8FF', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  s360: { color: '#6B21A8', fontWeight: 800 },
  s361: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 },
  s362: { fontWeight: 700, color: '#004080', fontSize: '1rem' },
  s363: { color: styles.palette.slateLight, fontWeight: 500 },
  s364: {
                          p: 2,
                          borderRadius: '16px',
                          border: '1px solid rgba(15, 23, 42, 0.08)',
                          backgroundColor: '#FAFAFD'
                        },
  s365: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 },
  s366: { fontWeight: 700, color: styles.palette.slateLight },
  s367: { display: 'flex', justifyContent: 'center', pt: 1 },
  s368: {
                        borderRadius: '24px',
                        borderColor: '#0284C7',
                        color: '#0284C7',
                        textTransform: 'none',
                        fontWeight: 600,
                        px: 3,
                        py: 0.8,
                        '&:hover': {
                          borderColor: '#0369A1',
                          backgroundColor: 'rgba(2, 132, 199, 0.06)'
                        }
                      },
  s369: { px: 0, pb: 0, pt: 3, borderTop: '1px solid rgba(15, 23, 42, 0.08)' },
  fn370: (val: any): any => ({
            fontWeight: 600,
            fontSize: '0.75rem',
            backgroundColor: val === 'Aprobado' ? '#ECFDF5' : val === 'Cancelado' ? '#FEE2E2' : '#FEF3C7',
            color: val === 'Aprobado' ? '#059669' : val === 'Cancelado' ? '#DC2626' : '#D97706'
          }),
  fn371: (colorBg: any, colorText: any): any => ({
              backgroundColor: colorBg,
              color: colorText,
              fontWeight: 700,
              borderRadius: '8px'
            }),
  s372: { fontSize: '0.88rem', fontWeight: 800, color: '#047857' },
  s373: { fontSize: '0.85rem', fontFamily: 'monospace', color: styles.palette.slateDark, fontWeight: 600 },
  s374: {
              borderRadius: '14px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              minWidth: 180,
              py: 0.5
            },
  s375: { fontSize: '15px !important' },
  s376: { backgroundColor: '#F1F5F9', color: '#334155', fontWeight: 600, fontSize: '0.78rem' },
  s377: { fontSize: '0.86rem', color: styles.palette.slateDark },
  s378: { fontWeight: 700, color: styles.palette.navy, textTransform: 'uppercase', letterSpacing: '0.5px' },
  s379: { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 },
  s380: { fontWeight: 600, color: styles.palette.slateDark, mb: 1 },
  s381: { color: '#16A34A', fontWeight: 600 },
  s382: { fontWeight: 700, color: styles.palette.navy, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 1 },
  s383: { py: 3, textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: 2, border: '1px dashed #CBD5E1' },
  s384: { fontWeight: 700, fontSize: '0.78rem', color: '#7E22CE', width: 140 },
  s385: { fontSize: '0.82rem' },
  s386: { fontSize: '0.82rem', color: styles.palette.slateLight },
  fn387: (m: any): any => ({ fontWeight: 700, color: m.Saldo_Disponible > 0 ? '#16A34A' : '#94A3B8', fontSize: '0.82rem' }),
  s388: {
                                      width: 110,
                                      '& input': { textAlign: 'right', fontWeight: 700, py: 0.8, fontSize: '0.84rem' }
                                    },
  s389: { fontWeight: 700, color: '#16A34A', fontSize: '0.84rem' },
  fn390: (unlockedGuias: any, row: any): any => ({ fontSize: 15, color: unlockedGuias.has(row.ID_GuiaRemision) ? styles.palette.success : '#D97706' }),
  s391: { fontWeight: 700, color: '#0F172A', fontFamily: 'monospace', fontSize: '0.85rem' },
  s392: { color: styles.palette.slateLight, display: 'block', maxWidth: 220, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' },
  s393: { fontSize: '0.85rem', color: styles.palette.slateDark },
  s394: { fontSize: '0.75rem', color: styles.palette.slateLight },
  s395: { fontSize: '0.85rem', fontWeight: 600, color: '#0284C7' },
  fn396: (val: any): any => ({
            fontSize: '0.85rem',
            fontWeight: val > 0 ? 700 : 500,
            color: val > 0 ? '#DC2626' : styles.palette.slateLight
          }),
  s397: { fontSize: '0.75rem' },
  s398: { color: '#0284C7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' },
  s399: {
                ...styles.components.buttonPrimary,
                backgroundColor: '#0284C7',
                '&:hover': { backgroundColor: '#0369A1' }
              },
  s400: {
                  color: styles.palette.slateLight,
                  '&:hover': { color: styles.palette.navy, backgroundColor: 'rgba(0, 51, 102, 0.08)' }
                },
  s401: { mr: 1.5, color: '#D97706' },
  s402: { borderRadius: '16px', p: 1 },
  s403: { display: 'flex', alignItems: 'center', gap: 1.2, fontWeight: 700, color: styles.palette.navy },
  s404: { mb: 2, borderRadius: '8px' },
  s405: { mt: 3 },
  s406: { border: '1px solid rgba(15, 23, 42, 0.08)', borderRadius: '12px' },
  s407: { backgroundColor: '#F8FAFC' },
  s408: { fontWeight: 700, color: '#0284C7', minWidth: 160 },
  s409: { fontFamily: 'monospace', fontWeight: 600 },
  s410: { textAlign: 'right', fontWeight: 700 },
  s411: { width: 140 },
  s412: { px: 3, pb: 2.5, pt: 2 },
  s413: { mb: 2.5, p: 2, backgroundColor: '#F8FAFC', borderRadius: '12px', border: '1px solid rgba(15, 23, 42, 0.08)' },
  s414: { color: styles.palette.slateLight, textTransform: 'uppercase', fontWeight: 700 },
  s415: { fontWeight: 700, color: styles.palette.navy, fontSize: '1rem' },
  s416: { color: styles.palette.slateLight, mb: 1, fontFamily: 'monospace' },
  s417: { backgroundColor: '#E0F2FE', color: '#0369A1', fontWeight: 600 },
  s418: { backgroundColor: '#FEE2E2', color: '#B91C1C', fontWeight: 600 },
  s419: { backgroundColor: '#DCFCE7', color: '#15803D', fontWeight: 700 },
  s420: { border: '2px dashed #CBD5E1', borderRadius: '12px', p: 2, textAlign: 'center' },
  s421: { maxHeight: 150, borderRadius: 8, objectFit: 'contain', border: '1px solid #E2E8F0' },
  s422: { color: styles.palette.slateLight, display: 'block', mb: 1 },
  s423: { px: 3, pb: 2.5, pt: 1 },
  s424: {
                  ...styles.components.buttonPrimary,
                  backgroundColor: '#D97706',
                  '&:hover': { backgroundColor: '#B45309' }
                },
  s425: { fontWeight: 800, color: styles.palette.navy, pb: 0.5 },
  s426: { mb: 2, p: 2, backgroundColor: '#F8FAFC', borderRadius: '12px' },
  s427: { color: '#DC2626' },
  s428: { color: '#047857' },
  s429: { borderRadius: '12px' },
  s430: { p: 2, '&:last-child': { pb: 2 } },
  s431: { fontWeight: 700, backgroundColor: '#FEF3C7', color: '#92400E' },
  s432: { fontWeight: 700, color: '#DC2626', fontSize: '0.9rem' },
  s433: { color: styles.palette.slateDark, mb: 1.5 },
  s434: { display: 'flex', alignItems: 'center', gap: 2, mt: 1, p: 1, backgroundColor: '#F1F5F9', borderRadius: '8px' },
  s435: { width: 80, height: 60, objectFit: 'cover', borderRadius: 6, border: '1px solid #CBD5E1' },
  s436: { fontWeight: 600, display: 'block' },
  s437: { textTransform: 'none', p: 0, fontSize: '0.75rem', color: '#0284C7' },
  s438: { textAlign: 'center', py: 4 },
  s439: { fontSize: 48, color: '#10B981', mb: 1 },
  s440: { px: 3, pb: 2.5 },
  s441: { fontSize: '0.86rem', color: styles.palette.slateDark, fontWeight: 600 },
  s442: { fontSize: '0.84rem', color: styles.palette.slateLight },
  s443: { fontSize: '0.74rem', height: 22, backgroundColor: '#F1F5F9' },
  s444: { textTransform: 'none', fontSize: '0.78rem', py: 0.2 },
  s445: { borderRadius: 2, border: '1px solid #E2E8F0', mb: 3, p: 0.5 },
  s446: { fontWeight: 700, textTransform: 'none', fontSize: '0.88rem' },
  s447: { mb: 0.5 },
  s448: { fontSize: '0.84rem', color: styles.palette.slateDark, fontWeight: 500 },
  s449: { fontWeight: 700, color: '#16A34A', fontSize: '0.88rem' },
  s450: {
                  ...styles.components.buttonPrimary,
                  backgroundColor: '#16A34A',
                  '&:hover': { backgroundColor: '#15803D' }
                },
  s451: { fontSize: '0.88rem', gap: 1.5, color: '#16A34A', fontWeight: 600 },
  s452: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    backgroundColor: '#F8FAFC',
                    borderBottom: '1px solid #E2E8F0',
                    py: 2
                  },
  s453: { color: '#16A34A' },
  s454: { color: styles.palette.slateDark, mb: 2 },
  s455: { p: 3, pt: '28px !important' },
  s456: { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2.5, pt: 1, alignItems: 'flex-start' },
  s457: { pt: 0.5 },
  s458: { fontWeight: 600, color: styles.palette.slateDark, display: 'block', mb: 0.8 },
  s459: { textTransform: 'none', borderRadius: '12px', py: 0.8, px: 2 },
  s460: { color: '#16A34A', fontWeight: 600, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  s461: { textTransform: 'none', fontWeight: 600 },
  s462: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '45%' },
  s463: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '15%' },
  s464: { width: 40 },
  s465: { width: 100, '& input': { textAlign: 'right' } },
  s466: { fontWeight: 700, fontSize: '0.84rem', color: styles.palette.navy },
  s467: { display: 'flex', justifyContent: 'flex-end', mt: 2, px: 1 },
  s468: { mt: 3, textAlign: 'center' },
  s469: { fontSize: '0.76rem', color: styles.palette.slateLight },
  s470: {
                      textTransform: 'none',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#7E22CE',
                      borderColor: '#D8B4FE',
                      '&:hover': {
                        backgroundColor: '#FAF5FF',
                        borderColor: '#7E22CE'
                      }
                    },
  s471: { fontSize: '18px', color: styles.palette.slateLight },
  s472: { fontSize: '0.86rem', color: styles.palette.slateDark, fontWeight: 500 },
  s473: { width: '100%', minHeight: '100vh', backgroundColor: '#F8FAFC', p: 3 },
  s474: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 },
  s475: { display: 'flex', alignItems: 'center', gap: 2 },
  s476: { color: styles.palette.navy, fontSize: '1.75rem' },
  s477: { color: styles.palette.slateLight, mt: 0.2 },
  s478: { ...styles.components.buttonPrimary, whiteSpace: 'nowrap', px: 2.5 },
  s479: { mb: 2, borderRadius: 2 },
  s480: { fontWeight: 600, color: styles.palette.slateDark, display: 'block', mb: 0.5 },
  s481: { color: '#16A34A', fontWeight: 600, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  s482: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '50%' },
  s483: { fontWeight: 700, fontSize: '0.78rem', color: styles.palette.navy, width: '25%' },
  fn484: (stockDisp: any): any => ({
                                      backgroundColor: stockDisp > 0 ? '#E0F2FE' : '#FEE2E2',
                                      color: stockDisp > 0 ? '#0369A1' : '#B91C1C',
                                      fontWeight: 700,
                                      fontSize: '0.75rem'
                                    }),
  s485: { width: 110, '& input': { textAlign: 'right' } },
  s486: { ...styles.components.buttonPrimary, whiteSpace: 'nowrap' },
  s487: {
        borderRadius: '22px',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        backgroundColor: '#FFFFFF',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      },
  s488: { p: 3, flexGrow: 1 },
  s489: {
              width: 44,
              height: 44,
              borderRadius: '12px',
              backgroundColor: '#F3E8FF',
              color: '#7E22CE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            },
  s490: { my: 2 },
  s491: {
              p: 1.8,
              borderRadius: '14px',
              backgroundColor: '#FBFBFE',
              border: '1px solid rgba(15, 23, 42, 0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': { backgroundColor: '#F3E8FF', transform: 'translateX(4px)' }
            },
  s492: { color: '#7E22CE', fontSize: 22 },
  s493: { fontSize: 18, color: '#7E22CE' },
  s494: {
              p: 1.8,
              borderRadius: '14px',
              backgroundColor: '#FFF7ED',
              border: '1.5px solid #FFEDD5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': { backgroundColor: '#FFEDD5', transform: 'translateX(4px)' }
            },
  s495: { color: '#FF6600', fontSize: 22 },
  s496: { fontWeight: 800, color: styles.palette.slateDark },
  s497: {
        borderRadius: '22px',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        backgroundColor: '#FFFFFF',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)'
      },
  s498: {
              width: 44,
              height: 44,
              borderRadius: '12px',
              backgroundColor: '#E0F2FE',
              color: '#0284C7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            },
  s499: { my: 1.5 },
  s500: {
              p: 1.5,
              borderRadius: '12px',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              '&:hover': { backgroundColor: '#E0F2FE' }
            },
  s501: { fontSize: 16, color: '#0284C7' },
  s502: {
              width: 44,
              height: 44,
              borderRadius: '12px',
              backgroundColor: '#DCFCE7',
              color: '#16A34A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            },
  s503: {
              p: 1.5,
              borderRadius: '12px',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              '&:hover': { backgroundColor: '#DCFCE7' }
            },
  s504: { fontSize: 16, color: '#16A34A' },
  s505: {
          p: 3.5,
          borderRadius: '22px',
          background: 'linear-gradient(135deg, #003366 0%, #002244 100%)',
          color: '#FFFFFF',
          mb: 4,
          boxShadow: '0 10px 25px -5px rgba(0, 51, 102, 0.25)'
        },
  s506: { fontWeight: 800, mt: 0.5, mb: 1, letterSpacing: '-0.5px' },
  s507: { color: 'rgba(255,255,255,0.8)' },
  s508: { fontWeight: 700, color: styles.palette.slateDark, mb: 2 },
  s509: { p: 4, textAlign: 'center', borderRadius: '18px', backgroundColor: '#F8FAFC', border: '1px solid rgba(15, 23, 42, 0.08)' },
  // Estilos del área de Requerimientos (sidebar y tarjeta de detalle del proyecto)
  reqSidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    px: 1,
    py: 0.6,
    borderRadius: '6px',
    cursor: 'pointer',
    color: '#C084FC',
    '&:hover': { backgroundColor: 'rgba(255,255,255,0.05)' }
  },
  reqSidebarDot: { width: 8, height: 8, borderRadius: '50%', backgroundColor: '#C084FC' },
  fnReqNavItem: (isActive: any, activeProjectId: any): any => ({
    ...styles.layout.navItem,
    py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
    ...(isActive(`/proyectos/${activeProjectId}/requerimientos/generar`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
  }),
  fnOpNavItem: (isActive: any, activeProjectId: any): any => ({
    ...styles.layout.navItem,
    py: 0.6, px: 1, fontSize: '0.8rem', borderRadius: '6px',
    ...(isActive(`/proyectos/${activeProjectId}/requerimientos/ordenes-pago`) ? { backgroundColor: '#004080', color: '#FF6600', fontWeight: 700 } : {})
  }),
  reqIconBox: {
    width: 44,
    height: 44,
    borderRadius: '12px',
    backgroundColor: '#F3E8FF',
    color: '#7C3AED',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  reqCardRow: {
    p: 1.5,
    borderRadius: '12px',
    backgroundColor: '#F8FAFC',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    '&:hover': { backgroundColor: '#F3E8FF' }
  },
  reqIconAccent: { color: '#7C3AED', fontSize: 20 },
  reqArrowIcon: { fontSize: 16, color: '#7C3AED' },
};

