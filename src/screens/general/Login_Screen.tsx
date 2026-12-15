'use client';

import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Alert, Tabs, Tab } from '@mui/material';
import { supabase } from '@/lib/supabase';
import { styles } from '@/theme/styles';

export default function LoginScreen() {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  // Campos de inicio de sesión y registro
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: 'login' | 'register') => {
    setActiveTab(newValue);
    setError(null);
    setSuccessMessage(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
    }
    // La redirección es manejada por AuthContext
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedEmail = email.trim();

    // Nombre y Apellido son obligatorios y no pueden guardarse como null ni vacíos
    if (!trimmedFirstName || !trimmedLastName) {
      setError('El nombre y el apellido son obligatorios.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            nombre: trimmedFirstName,
            apellido: trimmedLastName,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      const createdUser = data.user;
      if (!createdUser) {
        setError('No se pudo completar el registro de la cuenta.');
        setLoading(false);
        return;
      }

      // Guarda Nombre y Apellido en la tabla Detalle_Usuario vinculados al UUID del usuario
      const { error: detailError } = await supabase.from('Detalle_Usuario').insert([
        {
          ID_Usuario: createdUser.id,
          Nombre: trimmedFirstName,
          Apellido: trimmedLastName,
        },
      ]);

      if (data.session) {
        if (detailError) {
          setError(`La cuenta fue creada, pero no se pudo guardar Detalle_Usuario: ${detailError.message}`);
          setLoading(false);
          return;
        }
        // Con sesión activa, AuthContext redirige automáticamente al panel principal
        return;
      }

      // Si Supabase exige confirmación por correo, AuthContext sincronizará Detalle_Usuario en el primer inicio de sesión si RLS bloqueó el insert previo
      setSuccessMessage(
        'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
      );
      setPassword('');
      setConfirmPassword('');
      setActiveTab('login');
      setLoading(false);
    } catch (err: any) {
      setError(err?.message || 'Ocurrió un error al crear la cuenta.');
      setLoading(false);
    }
  };

  return (
    <Box sx={styles.inline.s174}>
      <Box sx={styles.inline.s175}>
        <Typography variant="h5" sx={styles.inline.s176}>
          {activeTab === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}
        </Typography>

        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Iniciar Sesión" value="login" />
          <Tab label="Crear Cuenta" value="register" />
        </Tabs>

        {error && (
          <Alert severity="error" sx={styles.inline.s177}>
            {error}
          </Alert>
        )}

        {successMessage && (
          <Alert severity="success" sx={styles.inline.s177}>
            {successMessage}
          </Alert>
        )}

        {activeTab === 'login' ? (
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
        ) : (
          <form onSubmit={handleRegister}>
            <TextField
              fullWidth
              label="Nombre"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              margin="normal"
              required
              sx={styles.components.input}
            />
            <TextField
              fullWidth
              label="Apellido"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              margin="normal"
              required
              sx={styles.components.input}
            />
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
              helperText="Mínimo 6 caracteres"
              sx={styles.components.input}
            />
            <TextField
              fullWidth
              label="Confirmar Contraseña"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
              {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
            </Button>
          </form>
        )}
      </Box>
    </Box>
  );
}
