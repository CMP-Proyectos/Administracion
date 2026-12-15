'use client';

import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  IconButton,
  Box,
  Button
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { styles } from '@/theme/styles';

interface FotoPreviewDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  fotoUrl?: string | null;
  emptyMessage?: string;
}

export default function FotoPreviewDialog({
  open,
  onClose,
  title,
  fotoUrl,
  emptyMessage = 'No se adjuntó fotografía para este registro.'
}: FotoPreviewDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: styles.dialogs.paperRounded }}
    >
      <DialogTitle sx={styles.dialogs.header}>
        <Typography variant="subtitle1" sx={styles.dialogs.titleNavy}>
          {title}
        </Typography>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={styles.dialogs.contentCentered}>
        {fotoUrl ? (
          <Box sx={styles.flex.colCenterGap2}>
            <Box
              component="img"
              src={fotoUrl}
              alt={title}
              sx={styles.dialogs.photoModalImg}
            />
            <Button
              variant="outlined"
              size="small"
              startIcon={<OpenInNewIcon />}
              href={fotoUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={styles.components.buttonRefresh}
            >
              Abrir en pestaña nueva
            </Button>
          </Box>
        ) : (
          <Typography variant="body2" sx={styles.typography.body}>
            {emptyMessage}
          </Typography>
        )}
      </DialogContent>

      <DialogActions sx={styles.dialogs.actionsFooter}>
        <Button onClick={onClose} variant="contained" sx={styles.components.buttonPrimary}>
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

