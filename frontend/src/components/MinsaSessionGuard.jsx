
import { createContext, useContext, useEffect, useRef, useState } from "react";

const MinsaSessionContext = createContext(null);

const SESSION_URL = "/backend/auth/session/";
const LOGIN_URL = "/backend/auth/";

const SESSION_CHECK_INTERVAL = 10000; // 10 segundos

export function useMinsaSession() {
  return useContext(MinsaSessionContext);
}

export default function MinsaSessionGuard({ children }) {
  const [state, setState] = useState("checking");
  const [session, setSession] = useState(null);

  const checkingRef = useRef(false);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;

    const verificarSesion = async () => {
      // Evitar solicitudes simultáneas.
      if (checkingRef.current || !activeRef.current) {
        return;
      }

      checkingRef.current = true;

      try {
        const response = await fetch(SESSION_URL, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const contentType = response.headers.get("content-type") || "";

        if (!response.ok || !contentType.includes("application/json")) {
          throw new Error(
            `Respuesta de sesión inválida (HTTP ${response.status})`
          );
        }

        const data = await response.json();

        if (!data?.authenticated || !data?.user) {
          throw new Error("La sesión institucional ya no está activa.");
        }

        if (activeRef.current) {
          setSession(data);
          setState("authenticated");
        }
      } catch (error) {
        console.warn(
          "MinsaLogin: no se pudo validar la sesión.",
          error.message
        );

        if (activeRef.current) {
          setSession(null);
          setState("unauthenticated");
        }
      } finally {
        checkingRef.current = false;
      }
    };

    // Primera comprobación al cargar la aplicación.
    verificarSesion();

    // Comprobar periódicamente cada 10 segundos.
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        verificarSesion();
      }
    }, SESSION_CHECK_INTERVAL);

    // Comprobar inmediatamente cuando el usuario regrese a la pestaña.
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verificarSesion();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      activeRef.current = false;
      window.clearInterval(intervalId);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  useEffect(() => {
    if (state === "unauthenticated") {
      window.location.assign(LOGIN_URL);
    }
  }, [state]);

  if (state !== "authenticated") {
    return null;
  }

  return (
    <MinsaSessionContext.Provider value={session}>
      {children}
    </MinsaSessionContext.Provider>
  );
}
