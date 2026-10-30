import { styles } from '@/theme/styles';
import React from 'react';
import { Box, Typography } from '@mui/material';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
}

export default function StatsCard({ title, value, icon }: StatsCardProps) {
  return (
    <Box sx={styles.components.statsCard}>
      <Box sx={styles.inline.s124}>
        <Typography sx={styles.components.statLabel}>{title}</Typography>
        {icon && <Box sx={styles.inline.s125}>{icon}</Box>}
      </Box>
      <Typography sx={styles.components.statValue}>{value}</Typography>
    </Box>
  );
}
