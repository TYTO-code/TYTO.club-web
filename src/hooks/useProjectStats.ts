import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getProjects,
  type ProjectStatsWithId,
} from "../services/projectService";

export function useProjectStats() {
  const [
    projects,
    setProjects,
  ] = useState<
    ProjectStatsWithId[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  const refreshProjects =
    useCallback(
      async (): Promise<void> => {
        setLoading(true);
        setError(null);

        try {
          const projectList =
            await getProjects();

          setProjects(
            projectList
          );
        } catch (
          fetchError
        ) {
          console.error(
            "Erro ao carregar projetos:",
            fetchError
          );

          const message =
            fetchError instanceof
              Error
              ? fetchError.message
              : "Falha ao carregar projetos.";

          setError(message);
        } finally {
          setLoading(false);
        }
      },
      []
    );

  useEffect(() => {
    const timeoutId =
      window.setTimeout(
        () => {
          void refreshProjects();
        },
        0
      );

    return () => {
      window.clearTimeout(
        timeoutId
      );
    };
  }, [refreshProjects]);

  return {
    projects,
    loading,
    error,
    refreshProjects,
  };
}