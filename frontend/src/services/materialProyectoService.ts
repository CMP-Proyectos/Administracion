import { supabase } from '../lib/supabase';
import { MaterialProyecto } from '../types/material_proyecto';
import { Material } from '../types/material';

export interface CreateMaterialProyectoData {
  material: {
    Familia: string;
    Item: string;
    Tipo: string;
    Unidad?: string;
  };
  proyecto: {
    Metrado_Contractual: number;
    CU_Contractual: number;
    Caracteristicas: Record<string, string>;
  };
}

export const materialProyectoService = {
  getByProject: async (projectId: number): Promise<MaterialProyecto[]> => {
    try {
      const { data, error } = await supabase
        .from('Material_Proyecto')
        .select('*, Material(*)')
        .eq('ID_Proyecto', projectId)
        .order('ID_MaterialProyecto', { ascending: false });

      if (error) {
        console.error(`Error fetching Material_Proyecto for project ${projectId}:`, error);
        return [];
      }
      return data || [];
    } catch (err) {
      console.error('Error in materialProyectoService.getByProject:', err);
      return [];
    }
  },

  create: async (projectId: number, data: CreateMaterialProyectoData) => {

    const { data: newMaterial, error: matError } = await supabase
      .from('Material')
      .insert([{
        Familia: data.material.Familia,
        Item: data.material.Item,
        Tipo: data.material.Tipo,
        Unidad: data.material.Unidad || null,
      }])
      .select()
      .single();

    if (matError) {
      console.error('Error insertando en tabla Material:', matError);
      throw matError;
    }

    const { data: newMP, error: mpError } = await supabase
      .from('Material_Proyecto')
      .insert([{
        ID_Proyecto: projectId,
        ID_Material: newMaterial.ID_Material,
        CU_Contractual: data.proyecto.CU_Contractual,
        Metrado_Contractual: data.proyecto.Metrado_Contractual,
        Caracteristicas: data.proyecto.Caracteristicas,
      }])
      .select('*, Material(*)')
      .single();

    if (mpError) {
      console.error('Error insertando en tabla Material_Proyecto:', mpError);
      throw mpError;
    }

    return newMP;
  },

  update: async (
    idMaterialProyecto: number,
    idMaterial: number,
    data: CreateMaterialProyectoData
  ) => {

    const { error: matError } = await supabase
      .from('Material')
      .update({
        Familia: data.material.Familia,
        Item: data.material.Item,
        Tipo: data.material.Tipo,
        Unidad: data.material.Unidad || null,
      })
      .eq('ID_Material', idMaterial);

    if (matError) {
      console.error('Error actualizando tabla Material:', matError);
      throw matError;
    }

    const { data: updatedMP, error: mpError } = await supabase
      .from('Material_Proyecto')
      .update({
        CU_Contractual: data.proyecto.CU_Contractual,
        Metrado_Contractual: data.proyecto.Metrado_Contractual,
        Caracteristicas: data.proyecto.Caracteristicas,
      })
      .eq('ID_MaterialProyecto', idMaterialProyecto)
      .select('*, Material(*)')
      .single();

    if (mpError) {
      console.error('Error actualizando tabla Material_Proyecto:', mpError);
      throw mpError;
    }

    return updatedMP;
  },

  delete: async (idMaterialProyecto: number, idMaterial?: number) => {

    const { error: mpError } = await supabase
      .from('Material_Proyecto')
      .delete()
      .eq('ID_MaterialProyecto', idMaterialProyecto);

    if (mpError) {
      console.error('Error eliminando de Material_Proyecto:', mpError);
      throw mpError;
    }

    if (idMaterial) {
      const { error: matError } = await supabase
        .from('Material')
        .delete()
        .eq('ID_Material', idMaterial);

      if (matError) {
        console.warn('Advertencia al eliminar material vinculado en tabla Material:', matError);
      }
    }

    return true;
  }
};
