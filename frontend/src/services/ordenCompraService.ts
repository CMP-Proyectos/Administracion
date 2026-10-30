import axios from 'axios';
import { supabase } from '../lib/supabase';
import { OrdenCompra } from '../types/orden_compra';

const SELECT_ORDEN_FIELDS = '*, Detalle_OrdenCompra(*, Material(*)), Proveedor(*), Proyectos(*)';

export const ordenCompraService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('Orden_Compra')
      .select(SELECT_ORDEN_FIELDS)
      .order('ID_OrdenCompra', { ascending: false });

    if (error) {
      console.error('Error fetching ordenes de compra:', error);
      return [];
    }
    return data || [];
  },

  getByProject: async (projectId: number) => {
    const { data, error } = await supabase
      .from('Orden_Compra')
      .select(SELECT_ORDEN_FIELDS)
      .eq('ID_Proyecto', projectId)
      .order('ID_OrdenCompra', { ascending: false });

    if (error) {
      console.error('Error fetching ordenes de compra por proyecto:', error);
      return [];
    }
    return data || [];
  },

  getCount: async (): Promise<number> => {
    const { count, error } = await supabase
      .from('Orden_Compra')
      .select('*', { count: 'exact', head: true });
    if (error) return 0;
    return count || 0;
  },

  getById: async (id: number) => {
    const { data, error } = await supabase
      .from('Orden_Compra')
      .select(SELECT_ORDEN_FIELDS)
      .eq('ID_OrdenCompra', id)
      .single();

    if (error) throw error;
    return data;
  },

  create: async (data: OrdenCompra) => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};

    const response = await axios.post('/api/ordenes', data, { headers });
    return response.data;
  },

  update: async (id: number, data: OrdenCompra) => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};

    const response = await axios.put(`/api/ordenes/${id}`, data, { headers });
    return response.data;
  },

  delete: async (id: number) => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};

    const response = await axios.delete(`/api/ordenes/${id}`, { headers });
    return response.data;
  }
};

