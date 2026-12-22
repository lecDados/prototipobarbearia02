import { useCallback, useEffect, useRef } from "react";
import wakoParado from "@/assets/wako-acenando-parado.jpg";
import wakoVideo from "@/assets/wako-acenando.mp4";

const INTERVALO_ACENO = 5 * 60 * 1000; // acena sozinho a cada 5 minutos

// Wako parado no primeiro quadro; o vídeo só roda quando `sinal` muda (nova mensagem) ou a cada 5 min.
export function WakoAcenando({ sinal }: { sinal: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const sinalAnterior = useRef(sinal);

  const acenar = useCallback(() => {
    const video = ref.current;
    if (!video || !video.paused) return;
    video.currentTime = 0;
    void video.play().catch(() => {});
  }, []);

    useEffect(() => {
    const inicio = setTimeout(acenar, 2000);
    const timer = setInterval(acenar, INTERVALO_ACENO);
    return () => { clearTimeout(inicio); clearInterval(timer); };
  }, [acenar]);

  useEffect(() => {
    if (sinal === sinalAnterior.current) return;
    sinalAnterior.current = sinal;
    acenar();
  }, [sinal, acenar]);

  return (
    <video
      ref={ref}
      src={wakoVideo}
      poster={wakoParado}
      muted
      playsInline
      preload="auto"
      aria-label="Wako"
            onEnded={(e) => { e.currentTarget.currentTime = 0; }}
      onPointerEnter={acenar}
    />
  );
}
