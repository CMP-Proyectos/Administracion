import { supabase } from '../lib/supabase';
import { Proyecto } from '../types/proyecto';

export const proyectoService = {
  getAll: async (): Promise<Proyecto[]> => {
    try {
      const { data, error } = await supabase.from('Proyectos').select('*');
      if (error) {
        console.error('Error fetching Proyectos from Supabase:', error);
        return [];
      }
      return (data || []).map((item: any) => ({
        ID_Proyecto: item.ID_Proyecto,
        Nombre_Proyecto: item.Nombre_Proyecto || `Proyecto ${item.ID_Proyecto}`
      }));
    } catch (err) {
      console.error('Error in proyectoService.getAll', err);
      return [];
    }
  },

  getCount: async (): Promise<number> => {
    const { count, error } = await supabase
      .from('Proyectos')
      .select('*', { count: 'exact', head: true });
    if (error) return 0;
    return count || 0;
  },

  getById: async (id: number): Promise<Proyecto | null> => {
    try {
      const { data, error } = await supabase
        .from('Proyectos')
        .select('*')
        .eq('ID_Proyecto', id)
        .single();

      if (error || !data) {
        return {
          ID_Proyecto: id,
          Nombre_Proyecto: `Proyecto ${id}`
        };
      }

      return {
        ID_Proyecto: data.ID_Proyecto,
        Nombre_Proyecto: data.Nombre_Proyecto || `Proyecto ${data.ID_Proyecto}`
      };
    } catch {
      return {
        ID_Proyecto: id,
        Nombre_Proyecto: `Proyecto ${id}`
      };
    }
  },

  create: async (proyecto: Partial<Proyecto>) => {
    const { data, error } = await supabase
      .from('Proyectos')
      .insert([{ Nombre_Proyecto: proyecto.Nombre_Proyecto }])
      .select()
      .single();

    if (error) {
      console.error('Error inserting into Proyectos:', error);
      throw error;
    }
    return data;
  },

  update: async (id: number, proyecto: Partial<Proyecto>) => {
    const { data, error } = await supabase
      .from('Proyectos')
      .update({ Nombre_Proyecto: proyecto.Nombre_Proyecto })
      .eq('ID_Proyecto', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating Proyectos:', error);
      throw error;
    }
    return data;
  },

  delete: async (id: number) => {
    const { error } = await supabase
      .from('Proyectos')
      .delete()
      .eq('ID_Proyecto', id);

    if (error) {
      console.error('Error deleting from Proyectos:', error);
      throw error;
    }
    return true;
  }
};

