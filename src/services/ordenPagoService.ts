import axios from 'axios';
import { supabase } from '@/lib/supabase';
import { getUserFullNamesMap } from '@/lib/userProfileHelper';
import {
  EstadoOrdenPago,
  OrdenPago,
  OrdenPagoFormInput,
} from '@/types/orden_pago';

const SELECT_ORDEN_PAGO_FIELDS = `
  *,
  Orden_Pago_Archivos(*),
  Detalle_OrdenPago(
    *,
    Detalle_Requerimiento(
      *,
      Requerimiento(ID_Requerimiento, Numero_Requerimiento, ID_Usuario, Moneda),
      Especialidad(*),
      Naturaleza(*),
      Unidad(*),
      Proveedor(*)
    )
  )
`;

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export const ordenPagoService = {
  getByProject: async (projectId: number): Promise<OrdenPago[]> => {
    const { data, error } = await supabase
      .from('Orden_Pago')
      .select(SELECT_ORDEN_PAGO_FIELDS)
      .eq('ID_Proyecto', projectId)
      .order('ID_OrdenPago', { ascending: false });

    if (error) throw error;

    const rows = (data || []) as OrdenPago[];
    const coordMap = await getUserFullNamesMap(
      supabase,
      rows.map((r) => r.ID_Coordinador)
    );

    return rows.map((op) => ({
      ...op,
      Coordinador: coordMap.get(op.ID_Coordinador) || 'Sin nombre registrado',
      Detalle_OrdenPago: [...(op.Detalle_OrdenPago || [])].sort(
        (a, b) => (a.Numero_Item || 0) - (b.Numero_Item || 0)
      ),
      // Ordena los archivos de forma descendente para asegurar que el índice 0 sea siempre el Excel más reciente
      Orden_Pago_Archivos: [...(op.Orden_Pago_Archivos || [])].sort(
        (a, b) => (b.ID_OrdenPago_Archivos || 0) - (a.ID_OrdenPago_Archivos || 0)
      ),
    }));
  },

  create: async (input: OrdenPagoFormInput) => {
    const headers = await getAuthHeaders();
    const response = await axios.post('/api/ordenes-pago', input, { headers });
    return response.data;
  },

  update: async (idOrdenPago: number, input: OrdenPagoFormInput) => {
    const headers = await getAuthHeaders();
    const response = await axios.put(`/api/ordenes-pago/${idOrdenPago}`, input, { headers });
    return response.data;
  },

  updateEstado: async (idOrdenPago: number, estado: EstadoOrdenPago) => {
    const headers = await getAuthHeaders();
    const response = await axios.patch(
      `/api/ordenes-pago/${idOrdenPago}`,
      { Estado: estado },
      { headers }
    );
    return response.data;
  },

  delete: async (idOrdenPago: number) => {
    const headers = await getAuthHeaders();
    const response = await axios.delete(`/api/ordenes-pago/${idOrdenPago}`, { headers });
    return response.data;
  },
};
