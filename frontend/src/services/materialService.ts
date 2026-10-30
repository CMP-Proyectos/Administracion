import { supabase } from '../lib/supabase';
import { Material } from '../types/material';

export const materialService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('Material')
      .select('*')
      .order('ID_Material', { ascending: false });
    if (error) {
      console.error('Error fetching materiales:', error);
      return [];
    }
    return data || [];
  },

  getCount: async (): Promise<number> => {
    const { count, error } = await supabase
      .from('Material')
      .select('*', { count: 'exact', head: true });
    if (error) return 0;
    return count || 0;
  },

  getById: async (id: number) => {
    const { data, error } = await supabase
      .from('Material')
      .select('*')
      .eq('ID_Material', id)
      .single();
    if (error) return null;
    return data;
  },

  create: async (data: Partial<Material>) => {
    const payload = { ...data };
    if (!payload.CODIGO_MATERIAL) {
      delete payload.CODIGO_MATERIAL;
    }
    const { data: inserted, error } = await supabase
      .from('Material')
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return inserted;
  },

  update: async (id: number, data: Partial<Material>) => {
    const { data: updated, error } = await supabase
      .from('Material')
      .update(data)
      .eq('ID_Material', id)
      .select()
      .single();
    if (error) throw error;
    return updated;
  },

  delete: async (id: number) => {
    const { error } = await supabase
      .from('Material')
      .delete()
      .eq('ID_Material', id);
    if (error) throw error;
    return true;
  }
};

