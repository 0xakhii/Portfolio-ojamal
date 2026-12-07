export const ROOT: string;
export const PROJECTS_DIR: string;
export const CATALOG_PATH: string;
export interface LoadedProject {
  slug: string;
  dir: string;
  meta: any;
  errors: string[];
}
export function listProjectDirs(projectsDir?: string): string[];
export function loadProjects(projectsDir?: string): LoadedProject[];
export function builtFilesPresent(dir: string, slug: string): boolean;
export function toCatalogEntry(p: LoadedProject): any;
export function buildCatalog(projects: LoadedProject[]): any[];
