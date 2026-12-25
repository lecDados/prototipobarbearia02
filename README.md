# 💈 Wako — Gestão para barbearias

Protótipo de um sistema web para barbearias: fila online para os clientes e um painel para o barbeiro cuidar de atendimentos, equipe, estoque e finanças.

> **Objetivo do projeto:** o cliente corta o cabelo na sua vez, no horário certo.

## ✨ Funcionalidades

**Para o cliente (link público da fila)**
- Entrada na fila com nome e celular, sem criar conta
- Posição na fila e tempo estimado de espera
- Escolha de serviço e reserva opcional de horário
- Avisos no celular (Web Push)
- Combos, planos mensais, promoções e anúncios

**Para o barbeiro (painel com login)**
- Dashboard com fila, assinantes, agendamentos e planejamentos
- Gestão da fila: adicionar, atender e concluir
- Catálogo de serviços vinculado aos itens de estoque
- Estoque com alerta de quantidade mínima
- Funcionários, comissões, vales e pagamentos
- Contas a pagar
- Assinantes e planos
- Personalização da página pública
- Wako, o assistente com avisos de estoque, contas, metas e gastos

## 📸 Telas

### Dashboard
![Dashboard](screenshots/Dashboar.JPG)

### Fila online (painel do barbeiro)
![Fila online](screenshots/Fila%20online.JPG)

### Estoque
![Cadastro de produto no estoque](screenshots/Estoque.JPG)

### Pagamento de funcionários
![Pagamento de funcionários](screenshots/Pagamentos.JPG)

### Personalização
![Personalização de planos e promoções](screenshots/Personalizar.JPG)

### Visão do cliente no celular

<p align="center">
  <img src="screenshots/fila1.jpeg" alt="Posição na fila e combos" width="30%">
  <img src="screenshots/fila3.jpeg" alt="Planos mensais" width="30%">
  <img src="screenshots/fila2.jpeg" alt="Promoções e ordem da fila" width="30%">
</p>

## 🛠️ Tecnologias

- [React 19](https://react.dev) e TypeScript
- [TanStack Start](https://tanstack.com/start), Router e Query
- [Vite](https://vite.dev)
- [Tailwind CSS 4](https://tailwindcss.com), Radix UI e Lucide
- [Supabase](https://supabase.com) (banco de dados e autenticação)
- [Drizzle](https://orm.drizzle.team) (migrações)
- Recharts e Vitest
- Criado com apoio do [Lovable](https://lovable.dev) e [Claude](https://claude.ai)

## 🚀 Como rodar

Requisitos: Node.js 22.12 ou superior e npm.

```bash
git clone https://github.com/lecDados/prototipobarbearia02.git
cd prototipobarbearia02
npm install
npm run dev
```

O terminal mostra o endereço local do sistema.

### Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `VITE_SUPABASE_URL` e `SUPABASE_URL` | Endereço do projeto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_PUBLISHABLE_KEY` | Chave pública do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Operações no servidor (secreta) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Notificações Web Push |

⚠️ O arquivo `.env` é versionado neste repositório. **Não coloque chaves secretas nele.**

> **Banco de dados:** as migrações em `drizzle/` não criam todas as tabelas do sistema. Para usar um projeto Supabase novo, é preciso recriar o restante do esquema.

## 📜 Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Ambiente de desenvolvimento |
| `npm run build` | Versão de produção |
| `npm run preview` | Visualiza a versão de produção |
| `npm run lint` | Verifica o código |
| `npm run format` | Formata o código |
| `npx vitest run` | Executa os testes |

## 📁 Estrutura

```
src/
├── routes/        # páginas
├── components/    # componentes da interface
├── hooks/         # hooks de dados
├── lib/           # regras de negócio e testes
└── integrations/  # Supabase e Lovable
drizzle/           # migrações
public/            # service worker, manifest e ícones
screenshots/       # imagens deste README
```

## 🚧 Status

Protótipo em desenvolvimento. As pendências estão no [roadmap](roadmap.md).
