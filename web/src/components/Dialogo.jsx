import { useEffect, useRef } from "react";

export default function Dialogo({ children, fechar, tituloId, largura = "max-w-md", retornoRef }) {
  const dialogo = useRef(null);

  useEffect(() => {
    const elemento = dialogo.current;
    const acionador = retornoRef?.current ?? document.activeElement;
    elemento.showModal();
    return () => {
      elemento.close();
      if (acionador instanceof HTMLElement && acionador.isConnected && acionador.getClientRects().length) {
        acionador.focus();
      } else {
        document.getElementById("conteudo")?.focus();
      }
    };
  }, [retornoRef]);

  return (
    <dialog ref={dialogo} aria-labelledby={tituloId}
      onCancel={(evento) => { evento.preventDefault(); fechar(); }}
      className={`saude-dialog m-auto ${largura} bg-transparent text-inherit backdrop:bg-black/60 backdrop:backdrop-blur-sm`}>
      {children}
    </dialog>
  );
}
