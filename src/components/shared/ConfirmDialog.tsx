import { styles } from '@/theme/styles';
import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  confirmVariant?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = 'Eliminar',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onCancel} PaperProps={{ sx: styles.inline.s112 }}>
      <DialogTitle sx={styles.inline.s113}>{title}</DialogTitle>
      <DialogContent>
        <Typography sx={styles.inline.s7}>{message}</Typography>
      </DialogContent>
      <DialogActions sx={styles.inline.s114}>
        <Button onClick={onCancel} sx={styles.components.buttonSecondary}>
          Cancelar
        </Button>
        <Button
          onClick={onConfirm}
          sx={confirmVariant === 'primary' ? styles.components.buttonPrimary : styles.components.buttonDanger}
        >
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
