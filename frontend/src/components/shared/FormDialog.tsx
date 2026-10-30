import { styles } from '@/theme/styles';
import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box } from '@mui/material';

interface FormDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
  submitLabel?: string;
}

export default function FormDialog({ open, title, onClose, onSubmit, children, submitLabel = 'Guardar' }: FormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} PaperProps={{ sx: styles.components.modalPaper }}>
      <DialogTitle sx={styles.inline.s119}>{title}</DialogTitle>
      <form onSubmit={onSubmit}>
        <DialogContent sx={styles.inline.s120}>
          <Box sx={styles.inline.s121}>
            {children}
          </Box>
        </DialogContent>
        <DialogActions sx={styles.inline.s122}>
          <Button onClick={onClose} sx={styles.components.buttonSecondary}>
            Cancelar
          </Button>
          <Button type="submit" sx={styles.components.buttonPrimary}>
            {submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
