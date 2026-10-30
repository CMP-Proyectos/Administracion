import { supabase } from '../lib/supabase';
import { Activo } from '../types/activo';
import {
  sanitizeFolderSegment,
  sanitizeFileName,
  uploadToUserAssets,
  removeFromUserAssetsByUrl,
} from '../lib/storageHelper';

const SELECT_ACTIVO_FIELDS = `
  *,
  Proyectos (
    ID_Proyecto,
    Nombre_Proyecto
  ),
  Material:Material (
    ID_Material,
    CODIGO_MATERIAL,
    Item,
    Unidad,
    Familia,
    Tipo
  )
`;

export const activoService = {
  getAll: async (): Promise<Activo[]> => {
    try {
      const { data, error } = await supabase
        .from('Activos')
        .select(SELECT_ACTIVO_FIELDS)
        .order('ID_Activos', { ascending: false });

      if (error) {
        console.error('Error fetching Activos:', error);
        return [];
      }
      return data || [];
    } catch (err) {
      console.error('Error in activoService.getAll:', err);
      return [];
    }
  },

  getByProject: async (projectId: number): Promise<Activo[]> => {
    try {
      const { data, error } = await supabase
        .from('Activos')
        .select(SELECT_ACTIVO_FIELDS)
        .eq('ID_Proyecto', projectId)
        .order('ID_Activos', { ascending: false });

      if (error) {
        console.error(`Error fetching Activos for project ${projectId}:`, error);
        return [];
      }
      return data || [];
    } catch (err) {
      console.error(`Error in activoService.getByProject:`, err);
      return [];
    }
  },

  getUnassigned: async (): Promise<Activo[]> => {
    try {
      const { data, error } = await supabase
        .from('Activos')
        .select(SELECT_ACTIVO_FIELDS)
        .is('ID_Proyecto', null)
        .order('ID_Activos', { ascending: false });

      if (error) {
        console.error('Error fetching unassigned Activos:', error);
        return [];
      }
      return data || [];
    } catch (err) {
      console.error('Error in activoService.getUnassigned:', err);
      return [];
    }
  },

  uploadArchivo: async (file: File, numeroSerie: string): Promise<string> => {
    const cleanSerial = sanitizeFolderSegment(numeroSerie, 'SN');
    const cleanName = sanitizeFileName(file.name, 'archivo');
    const filePath = `Activos/${cleanSerial}_${Date.now()}_${cleanName}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type, upsert: false });
  },

  create: async (activo: Partial<Activo>, familia?: string) => {
    let idMaterial = activo.ID_Material ? Number(activo.ID_Material) : null;

    if (!idMaterial) {
      const fam = (familia || 'Equipos').trim();
      const familiaValid = fam.length >= 3 ? fam : 'Equipos';
      const numSerie = (activo.Numero_Serie || (activo as any)['Numero de Serie'] || '').trim();
      const modelo = (activo.Modelo || '').trim();
      const itemDesc = modelo ? `${modelo} (${numSerie})` : `Activo ${numSerie}`;

      try {
        const { data: newMat, error: matErr } = await supabase
          .from('Material')
          .insert([{
            Familia: familiaValid,
            Item: itemDesc,
            Tipo: 'Activo',
            Unidad: 'UND'
          }])
          .select()
          .single();

        if (matErr) {
          console.error('Error auto-creating Material for Activo:', matErr);
        } else if (newMat) {
          idMaterial = newMat.ID_Material;
        }
      } catch (e) {
        console.warn('Could not auto-create material for activo:', e);
      }
    }

    const payload: any = {
      Modelo: activo.Modelo || null,
      Numero_Serie: activo.Numero_Serie || (activo as any)['Numero de Serie'] || null,
      Serie: activo.Serie || null,
      Archivo: activo.Archivo || null,
      ID_Proyecto: activo.ID_Proyecto || null,
      ID_Material: idMaterial,
    };
    if (activo.Caracteristicas !== undefined) {
      payload.Caracteristicas = activo.Caracteristicas;
    }

    const { data, error } = await supabase
      .from('Activos')
      .insert([payload])
      .select(SELECT_ACTIVO_FIELDS)
      .single();

    if (error) {
      console.error('Error creating Activo:', error);
      throw error;
    }
    return data;
  },

  update: async (id: number, activo: Partial<Activo>, familia?: string) => {
    let idMaterial = activo.ID_Material ? Number(activo.ID_Material) : null;
    const numSerie = (activo.Numero_Serie || (activo as any)['Numero de Serie'] || '').trim();
    const modelo = (activo.Modelo || '').trim();
    const itemDesc = modelo ? `${modelo} (${numSerie})` : `Activo ${numSerie}`;

    if (idMaterial) {

      const matUpdate: any = { Item: itemDesc };
      if (familia && familia.trim().length >= 3) {
        matUpdate.Familia = familia.trim();
      }
      try {
        await supabase.from('Material').update(matUpdate).eq('ID_Material', idMaterial);
      } catch (e) {
        console.warn('Could not update associated Material:', e);
      }
    } else {

      const fam = (familia || 'Equipos').trim();
      const familiaValid = fam.length >= 3 ? fam : 'Equipos';
      try {
        const { data: newMat } = await supabase
          .from('Material')
          .insert([{
            Familia: familiaValid,
            Item: itemDesc,
            Tipo: 'Activo',
            Unidad: 'UND'
          }])
          .select()
          .single();
        if (newMat) {
          idMaterial = newMat.ID_Material;
        }
      } catch (e) {
        console.warn('Could not auto-create material on update:', e);
      }
    }

    const payload: any = {};
    if (activo.Modelo !== undefined) payload.Modelo = activo.Modelo;
    if (activo.Numero_Serie !== undefined) {
      payload.Numero_Serie = activo.Numero_Serie;
    } else if ((activo as any)['Numero de Serie'] !== undefined) {
      payload.Numero_Serie = (activo as any)['Numero de Serie'];
    }
    if (activo.Serie !== undefined) payload.Serie = activo.Serie;
    if (activo.Archivo !== undefined) payload.Archivo = activo.Archivo;
    if (activo.ID_Proyecto !== undefined) payload.ID_Proyecto = activo.ID_Proyecto;
    if (activo.Caracteristicas !== undefined) payload.Caracteristicas = activo.Caracteristicas;
    if (idMaterial) {
      payload.ID_Material = idMaterial;
    }

    const { data, error } = await supabase
      .from('Activos')
      .update(payload)
      .eq('ID_Activos', id)
      .select(SELECT_ACTIVO_FIELDS)
      .single();

    if (error) {
      console.error('Error updating Activo:', error);
      throw error;
    }
    return data;
  },

  assignProject: async (id: number, projectId: number | null) => {
    const { data, error } = await supabase
      .from('Activos')
      .update({ ID_Proyecto: projectId })
      .eq('ID_Activos', id)
      .select(SELECT_ACTIVO_FIELDS)
      .single();

    if (error) {
      console.error('Error assigning project to Activo:', error);
      throw error;
    }
    return data;
  },

  delete: async (id: number, archivoUrl?: string | null, idMaterial?: number | null) => {
    await removeFromUserAssetsByUrl(archivoUrl);

    const { error } = await supabase
      .from('Activos')
      .delete()
      .eq('ID_Activos', id);

    if (error) {
      console.error('Error deleting Activo:', error);
      throw error;
    }

    if (idMaterial) {
      try {
        await supabase.from('Material').delete().eq('ID_Material', idMaterial);
      } catch (e) {
        console.warn('No se pudo eliminar material vinculado (puede estar en uso):', e);
      }
    }

    return true;
  }
};
