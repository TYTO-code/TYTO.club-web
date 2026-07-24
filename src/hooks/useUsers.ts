import { useEffect, useState, } from "react";
import { getPublicUsers, type PublicUser } from "../services/userService";

export function useUsers(
  currentUserId?: string
) {
  const [users, setUsers] =
    useState<PublicUser[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoading(true);
      setError(null);

      try {
        const data =
          await getPublicUsers();

        if (!cancelled) {
          setUsers(
            data.filter(
              (user) =>
                user.uid !==
                currentUserId
            )
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          console.error(
            "Erro ao carregar usuários:",
            loadError
          );

          setUsers([]);

          setError(
            loadError instanceof Error
              ? loadError.message
              : "Erro ao carregar usuários."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [currentUserId]);

  return {
    users,
    loading,
    error,
  };
}