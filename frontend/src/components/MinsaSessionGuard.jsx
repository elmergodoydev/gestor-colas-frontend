import { createContext, useContext, useEffect, useState } from "react";


const MinsaSessionContext = createContext(null);
const SESSION_URL = "/backend/auth/session/";
const LOGIN_URL = "/backend/auth/";


export function useMinsaSession() {
  return useContext(MinsaSessionContext);
}


export default function MinsaSessionGuard({ children }) {
  const [state, setState] = useState("checking");
  const [session, setSession] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(SESSION_URL, { credentials: "same-origin", cache: "no-store" })
      .then((response) => {
        const contentType = response.headers.get("content-type") || "";
        if (!response.ok || !contentType.includes("application/json")) {
          throw new Error(`Respuesta de sesión inválida (HTTP ${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        if (!data?.authenticated || !data?.user) {
          throw new Error("La respuesta no contiene una sesión autenticada o datos de usuario.");
        }
        if (active) {
          setSession(data);
          setState("authenticated");
          // Diagnóstico en consola del navegador. No se espera que el DNI sea mostrado.
          console.info("MinsaLogin: sesión obtenida", {
            authenticated: data.authenticated,
            userFields: Object.keys(data.user || {}),
            roles: data.user?.roles,
            currentEstablishment: data.user?.current_establishment,
            availableApps: Object.keys(data.user?.auth_apps || {}),
          });
        }
      })
      .catch((error) => {
        console.warn("MinsaLogin: no se pudo validar la sesión; se redirigirá al login.", error.message);
        if (active) setState("unauthenticated");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (state === "unauthenticated") window.location.assign(LOGIN_URL);
  }, [state]);


  if (state !== "authenticated") return null;
  return (
    <MinsaSessionContext.Provider value={session}>
      {children}
    </MinsaSessionContext.Provider>
  );
}
