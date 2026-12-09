import { useEffect, useState } from "react";
import wakoImg from "@/assets/wako.png";
import "./WakoAssistant.css";

type WakoAssistantProps = {
  /** Primeira mensagem da bolha. */
  mensagem?: string;
  /** Mensagem que substitui a primeira (apaga letra por letra e escreve esta). Vazio = não troca. */
  segundaMensagem?: string;
  /** Quanto esperar (ms) depois que a bolha assenta antes de trocar a mensagem. */
  esperaMs?: number;
  /** Nome exibido acima da bolha. */
  nome?: string;
  /** "start" alinha o nome ao começo do texto (como na referência); "center" centraliza sobre a bolha. */
  alinhamentoNome?: "start" | "center";
  /** Anima a entrada da bolha (gota que se estica). Padrão: ligado. */
  animado?: boolean;
  className?: string;
};

// A bolha termina de assentar 1,75 s depois de montar (0,25 s de atraso + 1,5 s de animação).
const FIM_DA_ANIMACAO_MS = 1750;

type Passo = { texto: string; espera: number };

/** Passos para apagar `de` da última letra à primeira e depois escrever `para`. */
function passosDeDigitacao(de: string, para: string, apagarMs = 35, pausaMs = 250, escreverMs = 55): Passo[] {
  const antes = Array.from(de);
  const depois = Array.from(para);
  const passos: Passo[] = [];
  for (let i = antes.length - 1; i >= 0; i--) passos.push({ texto: antes.slice(0, i).join(""), espera: i === 0 ? pausaMs : apagarMs });
  for (let i = 1; i <= depois.length; i++) passos.push({ texto: depois.slice(0, i).join(""), espera: escreverMs });
  return passos;
}

export function WakoAssistant({
  mensagem = "Oi, eu sou o Wako, seu assistente pessoal.",
  segundaMensagem = "Me chame quando quiser pelo chat.",
  esperaMs = 4000,
  nome = "Wako",
  alinhamentoNome = "start",
  animado = true,
  className = "",
}: WakoAssistantProps) {
  const [texto, setTexto] = useState(mensagem);

  useEffect(() => {
    setTexto(mensagem);
    if (!segundaMensagem) return;

    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const passos = reduzirMovimento ? [{ texto: segundaMensagem, espera: 0 }] : passosDeDigitacao(mensagem, segundaMensagem);
    let indice = 0;
    let timer = 0;
    const proximo = () => {
      const passo = passos[indice++];
      if (!passo) return;
      setTexto(passo.texto);
      timer = window.setTimeout(proximo, passo.espera);
    };
    timer = window.setTimeout(proximo, (animado ? FIM_DA_ANIMACAO_MS : 0) + esperaMs);
    return () => window.clearTimeout(timer);
  }, [mensagem, segundaMensagem, esperaMs, animado]);

  // O texto invisível reserva o espaço das linhas, para a bolha não "pular" enquanto se escreve.
  const reserva = segundaMensagem.length > mensagem.length ? segundaMensagem : mensagem;

  return (
    <div className={`wako ${className}`.trim()} data-name-align={alinhamentoNome} data-animado={animado}>
      <div className="wako__row">
        <div className="wako__avatar">
          <img src={wakoImg} alt={nome} draggable={false} />
        </div>
        <div className="wako__content">
          <p className="wako__name">{nome}</p>
          <div className="wako__bubble">
            <p className="wako__text">
              <span className="wako__reserva" aria-hidden="true">{reserva}</span>
              <span className="wako__digitado" aria-live="off">{texto}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
