import { styles } from '@/theme/styles';
import React from 'react';
import { Box, Typography } from '@mui/material';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
}

export default function StatsCard({ title, value, subtitle, icon }: StatsCardProps) {
  return (
    <Box sx={styles.components.statsCard}>
      <Box sx={styles.inline.s124}>
        <Typography sx={styles.components.statLabel}>{title}</Typography>
        {icon && <Box sx={styles.inline.s125}>{icon}</Box>}
      </Box>
      <Typography sx={styles.components.statValue}>{value}</Typography>
      {subtitle && (
        <Typography variant="caption" sx={{ color: styles.palette.slateMuted, mt: 0.5, display: 'block' }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
