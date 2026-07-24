import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getProjectMembers,
  type ProjectTeamMember,
} from "../services/projectService";

export function useProjectTeamMembers(
  projectId?: string
) {
  const [
    teamMembers,
    setTeamMembers,
  ] = useState<
    ProjectTeamMember[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  const refreshTeamMembers =
    useCallback(
      async (): Promise<void> => {
        if (!projectId) {
          setTeamMembers([]);
          setLoading(false);
          setError(null);
          return;
        }

        setLoading(true);
        setError(null);

        try {
          const members =
            await getProjectMembers(
              projectId
            );

          setTeamMembers(
            members
          );
        } catch (
          fetchError
        ) {
          console.error(
            "Erro ao carregar membros do projeto:",
            fetchError
          );

          const message =
            fetchError instanceof Error
              ? fetchError.message
              : "Falha ao carregar membros do projeto.";

          setTeamMembers([]);
          setError(message);
        } finally {
          setLoading(false);
        }
      },
      [projectId]
    );

  useEffect(() => {
    const timeoutId =
      window.setTimeout(
        () => {
          void refreshTeamMembers();
        },
        0
      );

    return () => {
      window.clearTimeout(
        timeoutId
      );
    };
  }, [refreshTeamMembers]);

  return {
    teamMembers,
    loading,
    error,
    refreshTeamMembers,
  };
}