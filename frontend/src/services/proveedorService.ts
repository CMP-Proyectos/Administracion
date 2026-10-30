import { supabase } from '../lib/supabase';
import { Proveedor } from '../types/proveedor';

export const proveedorService = {
  getAll: async () => {
    const { data, error } = await supabase.from('Proveedor').select('*');
    if (error) {
      console.error(error);
      return [];
    }
    return data || [];
  },

  getCount: async (): Promise<number> => {
    const { count, error } = await supabase
      .from('Proveedor')
      .select('*', { count: 'exact', head: true });
    if (error) return 0;
    return count || 0;
  },

  getById: async (id: number) => {
    const { data, error } = await supabase
      .from('Proveedor')
      .select('*')
      .eq('ID_Proveedor', id)
      .single();
    if (error) throw error;
    return data;
  },

  create: async (data: Proveedor) => {
    const { data: inserted, error } = await supabase
      .from('Proveedor')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return inserted;
  },

  update: async (id: number, data: Proveedor) => {
    const { data: updated, error } = await supabase
      .from('Proveedor')
      .update(data)
      .eq('ID_Proveedor', id)
      .select()
      .single();
    if (error) throw error;
    return updated;
  },

  delete: async (id: number) => {
    const { error } = await supabase
      .from('Proveedor')
      .delete()
      .eq('ID_Proveedor', id);
    if (error) throw error;
    return true;
  }
};

