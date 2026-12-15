'use client';

import React from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Stack, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Paper
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import CloseIcon from '@mui/icons-material/Close';
import { Activo } from '@/types/activo';
import { Proyecto } from '@/types/proyecto';
import { styles } from '@/theme/styles';

export interface CaracteristicaRow {
  id: string;
  key: string;
  value: string;
}

export function renderActivoFileCell(archivoUrl?: string | null) {
  if (!archivoUrl) {
    return (
      <Typography variant="caption" sx={styles.tables.cellItalicMuted}>
        Sin archivo
      </Typography>
    );
  }
  const isPdf = archivoUrl.toLowerCase().includes('.pdf');
  return (
    <Button
      size="small"
      variant="outlined"
      href={archivoUrl}
      target="_blank"
      rel="noopener noreferrer"
      startIcon={
        isPdf ? (
          <PictureAsPdfIcon sx={styles.tables.pdfFileIcon} />
        ) : (
          <ImageIcon sx={styles.tables.imageFileIcon} />
        )
      }
      endIcon={<OpenInNewIcon sx={styles.tables.openInNewSmallIcon} />}
      sx={styles.components.buttonFileCell}
    >
      {isPdf ? 'Ver PDF' : 'Ver Imagen'}
    </Button>
  );
}

export function renderActivoCaracteristicasCell(car: any) {
  if (!car || typeof car !== 'object' || Object.keys(car).length === 0) {
    return (
      <Typography variant="caption" sx={styles.tables.cellItalicMuted}>
        Sin características
      </Typography>
    );
  }
  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={styles.flex.wrapChipContainer}>
      {Object.entries(car).map(([k, v]) => (
        <Chip
          key={k}
          size="small"
          label={`${k}: ${v}`}
          sx={styles.chips.caracteristica}
        />
      ))}
    </Stack>
  );
}

interface ActivoFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  currentActivo: Partial<Activo>;
  setCurrentActivo: React.Dispatch<React.SetStateAction<Partial<Activo>>>;
  familiaActivo: string;
  setFamiliaActivo: (val: string) => void;
  proyectos?: Proyecto[];
  showProjectSelect?: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  caracteristicas: CaracteristicaRow[];
  handleAddCaracteristica: () => void;
  handleRemoveCaracteristica: (id: string) => void;
  handleUpdateCaracteristica: (id: string, field: 'key' | 'value', val: string) => void;
  isUploading: boolean;
}

export default function ActivoFormModal({
  open,
  onClose,
  onSubmit,
  currentActivo,
  setCurrentActivo,
  familiaActivo,
  setFamiliaActivo,
  proyectos = [],
  showProjectSelect = false,
  fileInputRef,
  handleFileChange,
  selectedFile,
  setSelectedFile,
  caracteristicas,
  handleAddCaracteristica,
  handleRemoveCaracteristica,
  handleUpdateCaracteristica,
  isUploading,
}: ActivoFormModalProps) {
  const activeValidCaracteristicasCount = caracteristicas.filter(
    (c) => c.key.trim() || c.value.trim()
  ).length;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: styles.dialogs.paperRounded22P24 }}
    >
      <DialogTitle sx={styles.dialogs.titleClean}>
        {currentActivo.ID_Activos ? 'Editar Activo' : 'Nuevo Activo'}
      </DialogTitle>

      <form onSubmit={onSubmit}>
        <DialogContent sx={styles.dialogs.contentFlushScroll}>
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle2" sx={styles.dialogs.sectionTitle}>
                1. Identificación del Activo
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Número de Serie"
                  value={currentActivo.Numero_Serie || currentActivo['Numero de Serie'] || ''}
                  onChange={(e) =>
                    setCurrentActivo({
                      ...currentActivo,
                      Numero_Serie: e.target.value,
                      'Numero de Serie': e.target.value,
                    })
                  }
                  required
                  placeholder="Ej: SN-492049102"
                  helperText="Identificador único del equipo para control de la empresa"
                  sx={styles.components.input}
                />

                <Box sx={styles.layout.grid2Cols}>
                  <TextField
                    label="Modelo"
                    value={currentActivo.Modelo || ''}
                    onChange={(e) => setCurrentActivo({ ...currentActivo, Modelo: e.target.value })}
                    placeholder="Ej: Excavadora CAT 320D, Estación Leica..."
                    sx={styles.components.input}
                  />
                  <TextField
                    label="Serie"
                    value={currentActivo.Serie || ''}
                    onChange={(e) => setCurrentActivo({ ...currentActivo, Serie: e.target.value })}
                    placeholder="Serie o placa adicional"
                    sx={styles.components.input}
                  />
                </Box>

                <TextField
                  label="Familia del Activo *"
                  value={familiaActivo}
                  onChange={(e) => setFamiliaActivo(e.target.value)}
                  required
                  placeholder="Ej: Equipos, Maquinaria, Vehículos, Herramientas..."
                  helperText="Se registrará automáticamente en el catálogo de materiales y generará su código (ej: EQU_0001)"
                  sx={styles.components.input}
                />

                {showProjectSelect && (
                  <TextField
                    select
                    label="Proyecto Asignado"
                    value={currentActivo.ID_Proyecto ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCurrentActivo({
                        ...currentActivo,
                        ID_Proyecto: val === '' ? null : Number(val),
                      });
                    }}
                    sx={styles.components.input}
                  >
                    <MenuItem value="">
                      <em>Almacén Central (Sin Asignar)</em>
                    </MenuItem>
                    {proyectos.map((p) => (
                      <MenuItem key={p.ID_Proyecto} value={p.ID_Proyecto}>
                        {p.Nombre_Proyecto}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </Stack>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={styles.dialogs.sectionTitle}>
                2. Archivo Adjunto (Imagen o PDF)
              </Typography>
              <Typography variant="caption" sx={styles.typography.captionBlockMb15}>
                Se guardará en la carpeta <strong>user-assets/Activos/</strong> con el número de serie como identificador.
              </Typography>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*,application/pdf"
                style={styles.hiddenInputStyle}
                onChange={handleFileChange}
              />

              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
                <Button
                  variant="outlined"
                  startIcon={<AttachFileIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  sx={styles.components.buttonUploadTrigger}
                >
                  {selectedFile
                    ? 'Cambiar Archivo'
                    : currentActivo.Archivo
                    ? 'Reemplazar Archivo'
                    : 'Seleccionar Imagen o PDF'}
                </Button>

                {selectedFile && (
                  <Chip
                    label={selectedFile.name}
                    onDelete={() => setSelectedFile(null)}
                    color="primary"
                    variant="outlined"
                    sx={styles.chips.fileSelected}
                  />
                )}

                {!selectedFile && currentActivo.Archivo && (
                  <Button
                    size="small"
                    variant="text"
                    href={currentActivo.Archivo}
                    target="_blank"
                    rel="noopener noreferrer"
                    startIcon={<OpenInNewIcon fontSize="small" />}
                    sx={styles.components.buttonTextPurple}
                  >
                    Ver Archivo Actual
                  </Button>
                )}
              </Stack>
            </Box>

            <Divider />

            <Box>
              <Box sx={styles.flex.rowBetweenMb2}>
                <Typography variant="subtitle2" sx={styles.dialogs.sectionTitleLarge}>
                  3. Características Técnicas
                </Typography>
                <Typography variant="caption" sx={styles.typography.mutedCaptionMedium}>
                  {activeValidCaracteristicasCount}{' '}
                  {activeValidCaracteristicasCount === 1
                    ? 'característica agregada'
                    : 'características agregadas'}
                </Typography>
              </Box>

              <Stack spacing={2} sx={styles.flex.spacerMb25}>
                {caracteristicas.map((car, index) => (
                  <Paper key={car.id} elevation={0} sx={styles.dialogs.caracteristicaCard}>
                    <Box sx={styles.flex.rowBetweenMb1}>
                      <Typography variant="caption" sx={styles.typography.mutedCaptionBold}>
                        Característica #{index + 1}
                      </Typography>
                      {caracteristicas.length > 1 && (
                        <Tooltip title="Eliminar fila">
                          <IconButton
                            size="small"
                            onClick={() => handleRemoveCaracteristica(car.id)}
                            sx={styles.tables.actionDeleteMutedBtn}
                          >
                            <CloseIcon sx={styles.tables.icon18} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                    <Box sx={styles.layout.grid2Cols}>
                      <TextField
                        size="small"
                        label="Nombre de la Característica"
                        placeholder="ej: potencia, peso, altura, marca..."
                        value={car.key}
                        onChange={(e) =>
                          handleUpdateCaracteristica(car.id, 'key', e.target.value)
                        }
                        sx={styles.components.input}
                      />
                      <TextField
                        size="small"
                        label="Valor"
                        placeholder="ej: 500 W, 12 kg, 240 V..."
                        value={car.value}
                        onChange={(e) =>
                          handleUpdateCaracteristica(car.id, 'value', e.target.value)
                        }
                        sx={styles.components.input}
                      />
                    </Box>
                  </Paper>
                ))}
              </Stack>

              <Box sx={styles.flex.centerRowPt1}>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={handleAddCaracteristica}
                  sx={styles.components.buttonAddOutlinePill}
                >
                  + Añadir Característica
                </Button>
              </Box>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={styles.dialogs.actionsCleanBorderTop}>
          <Button onClick={onClose} sx={styles.components.buttonSecondary} disabled={isUploading}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isUploading} sx={styles.components.buttonPrimaryPurple}>
            {isUploading ? 'Guardando y subiendo archivo...' : 'Guardar Activo'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

