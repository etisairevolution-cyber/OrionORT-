import { useCallback, useEffect, useState } from "react";

/**
 * OrionORT non ha più account: niente login Google/email/OAuth.
 * L'app è interamente locale sul telefono. Questo hook resta solo per
 * compatibilità con le schermate esistenti: riporta sempre "nessun utente"
 * e non apre mai portali di accesso.
 */
export function useAuth() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(false);
  }, []);
  const refresh = useCallback(async () => undefined, []);
  const logout = useCallback(async () => undefined, []);
  return {
    user: null,
    loading,
    error: null,
    isAuthenticated: false,
    refresh,
    logout,
  };
}
