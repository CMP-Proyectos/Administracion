import { supabase } from '../lib/supabase';

export type TipoMantenimiento = 'Preventivo' | 'Reactivo' | 'Calibración';

export interface Mantenimiento {
  ID_Mantenimiento?: number;
  ID_Activo: number;
  Fecha_Mantenimiento: string;
  Descripción_Mantenimiento?: string | null;
  Tipo_Mantenimiento: TipoMantenimiento | string;
}

export const mantenimientoService = {
  getByActivo: async (idActivo: number): Promise<Mantenimiento[]> => {
    try {
      const { data, error } = await supabase
        .from('Mantenimiento_Equipos')
        .select('*')
        .eq('ID_Activo', idActivo)
        .order('Fecha_Mantenimiento', { ascending: false });

      if (error) {
        console.error('Error fetching Mantenimiento_Equipos:', error);
        return [];
      }
      return data || [];
    } catch (err) {
      console.error('Error in mantenimientoService.getByActivo:', err);
      return [];
    }
  },

  create: async (data: Omit<Mantenimiento, 'ID_Mantenimiento'>): Promise<Mantenimiento> => {
    const payload = {
      ID_Activo: data.ID_Activo,
      Fecha_Mantenimiento: data.Fecha_Mantenimiento,
      Tipo_Mantenimiento: data.Tipo_Mantenimiento,
      Descripción_Mantenimiento: data.Descripción_Mantenimiento?.trim() || null
    };

    const { data: created, error } = await supabase
      .from('Mantenimiento_Equipos')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error creating Mantenimiento:', error);
      throw new Error(`Error al registrar mantenimiento: ${error.message}`);
    }

    return created;
  },

  delete: async (idMantenimiento: number): Promise<boolean> => {
    const { error } = await supabase
      .from('Mantenimiento_Equipos')
      .delete()
      .eq('ID_Mantenimiento', idMantenimiento);

    if (error) {
      console.error('Error deleting Mantenimiento:', error);
      throw new Error(`Error al eliminar mantenimiento: ${error.message}`);
    }

    return true;
  }
};
