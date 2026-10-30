import { styles } from '@/theme/styles';
import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Paper } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

interface Column {
  id: string;
  label: string;
  format?: (value: any, row?: any) => React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
  renderActions?: (row: any) => React.ReactNode;
}

export default function DataTable({ columns, data, onEdit, onDelete, renderActions }: DataTableProps) {
  return (
    <TableContainer component={Paper} sx={styles.components.tableContainer}>
      <Table>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell key={column.id} sx={styles.components.tableHeaderCell}>
                {column.label}
              </TableCell>
            ))}
            {(onEdit || onDelete || renderActions) && (
              <TableCell sx={styles.components.tableHeaderCell} align="right">
                Acciones
              </TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((row, index) => (
            <TableRow key={index} hover sx={styles.inline.s115}>
              {columns.map((column) => (
                <TableCell key={column.id} sx={styles.components.tableCell}>
                  {column.format ? column.format(row[column.id], row) : row[column.id]}
                </TableCell>
              ))}
              {(onEdit || onDelete || renderActions) && (
                <TableCell align="right" sx={styles.components.tableCell}>
                  {renderActions ? (
                    renderActions(row)
                  ) : (
                    <>
                      {onEdit && (
                        <IconButton onClick={() => onEdit(row)} size="small" sx={styles.inline.s116}>
                          <EditIcon />
                        </IconButton>
                      )}
                      {onDelete && (
                        <IconButton onClick={() => onDelete(row)} size="small" sx={styles.inline.s117}>
                          <DeleteIcon />
                        </IconButton>
                      )}
                    </>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length + 1} align="center" sx={styles.inline.s118}>
                No hay datos disponibles
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
