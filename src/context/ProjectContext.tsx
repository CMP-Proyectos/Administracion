'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Proyecto } from '../types/proyecto';
import { proyectoService } from '../services/proyectoService';

interface ProjectContextType {
  projects: Proyecto[];
  currentProject: Proyecto | null;
  selectProject: (project: Proyecto | null) => void;
  selectProjectById: (id: number) => void;
  isLoadingProjects: boolean;
  refreshProjects: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Proyecto[]>([]);
  const [currentProject, setCurrentProject] = useState<Proyecto | null>(null);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const pathname = usePathname();

  const refreshProjects = useCallback(async () => {
    setIsLoadingProjects(true);
    try {
      const data = await proyectoService.getAll();
      setProjects(data);
    } catch (err) {
      console.error('Error fetching projects in ProjectContext', err);
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  useEffect(() => {
    const match = pathname.match(/\/proyectos\/(\d+)/);
    if (match && match[1]) {
      const projectId = Number(match[1]);
      if (projects.length > 0) {
        const found = projects.find(p => p.ID_Proyecto === projectId);
        if (found) {
          setCurrentProject(found);
        } else {

          setCurrentProject({
            ID_Proyecto: projectId,
            Nombre_Proyecto: `Proyecto ${projectId}`
          });
        }
      }
    }
  }, [pathname, projects]);

  const selectProject = (project: Proyecto | null) => {
    setCurrentProject(project);
  };

  const selectProjectById = (id: number) => {
    const found = projects.find(p => p.ID_Proyecto === id);
    if (found) {
      setCurrentProject(found);
    } else {
      setCurrentProject({
        ID_Proyecto: id,
        Nombre_Proyecto: `Proyecto ${id}`
      });
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        currentProject,
        selectProject,
        selectProjectById,
        isLoadingProjects,
        refreshProjects
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
}
