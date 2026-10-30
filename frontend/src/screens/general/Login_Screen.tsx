'use client';

import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Alert } from '@mui/material';
import { supabase } from '@/lib/supabase';
import { styles } from '@/theme/styles';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
    // Redirect is handled by AuthContext
  };

  return (
    <Box sx={styles.inline.s174}>
      <Box sx={styles.inline.s175}>
        <Typography variant="h5" sx={styles.inline.s176}>
          Iniciar Sesión
        </Typography>

        {error && <Alert severity="error" sx={styles.inline.s177}>{error}</Alert>}

        <form onSubmit={handleLogin}>
          <TextField
            fullWidth
            label="Correo Electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
            required
            sx={styles.components.input}
          />
          <TextField
            fullWidth
            label="Contraseña"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
            required
            sx={styles.components.input}
          />
          <Button
            fullWidth
            type="submit"
            variant="contained"
            disabled={loading}
            sx={styles.inline.s178}
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </Button>
        </form>
      </Box>
    </Box>
  );
}
