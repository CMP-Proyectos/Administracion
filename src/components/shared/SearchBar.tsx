import { styles } from '@/theme/styles';
import React from 'react';
import { TextField, InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SearchBar({ value, onChange, placeholder = 'Buscar...' }: SearchBarProps) {
  return (
    <TextField
      variant="outlined"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      sx={styles.inline.s123}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon sx={styles.inline.s7} />
          </InputAdornment>
        ),
      }}
    />
  );
}
