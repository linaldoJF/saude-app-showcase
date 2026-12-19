import { useEffect, useState } from "react";
import api from "../lib/api";

export default function useSolicitacoes(endpoint) {
  const [state, setState] = useState({ items: [], status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(endpoint, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setState({ items: data, status: "success" });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ items: [], status: "error" });
      });
    return () => controller.abort();
  }, [endpoint, attempt]);

  function retry() {
    setState({ items: [], status: "loading" });
    setAttempt((value) => value + 1);
  }

  return { ...state, retry };
}
