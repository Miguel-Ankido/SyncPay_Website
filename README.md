# ⚡ SyncPay Website — Landing Page & Web Finance App (Serverless)

Repositório oficial do **site promocional e Painel Financeiro Web** do aplicativo **SyncPay (SmartFinance)**.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-Auth_&_DB-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Vercel-Deployment-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

---

## 🎯 Funcionalidades Principais

- **Landing Page & Distribuição Android Resiliente:** Download direto do `SyncPay.apk` via GitHub Releases sem bloqueio de pop-up no mobile, com guia rápido de instalação para Android 14+ e **Samsung Galaxy S24 (Bloqueador Automático / Play Protect)**.
- **Lista de Espera iOS (Waitlist):** Inscrição integrada diretamente à tabela `waitlist` do Supabase.
- **Autenticação Supabase Auth:** Login, Cadastro (com campo opcional de Renda Mensal Estimada), Recuperação de Senha e gestão persistente de sessão.
- **Painel Web com Paridade do App Mobile:**
  - **Visão Geral:** Saldo consolidado, entradas, saídas, orçamento restante, alertas automáticos de gastos acima da renda (85% e 100%) e fluxo semanal em SVG.
  - **Extrato & Transações (CRUD):** Receitas e despesas compatíveis bidirecionalmente com o app Android (`[bank=...]`, método de pagamento, vínculo com conta, soft delete `is_deleted`, filtros e exportação CSV).
  - **Carteiras & Contas:** Criação, edição, vínculo com instituições, saldo inicial e cálculo de saldo atualizado por conta.
  - **Limites & Orçamentos:** Metas mensais por categoria com gauge SVG, barras de status e validação frente à renda mensal.
  - **Gráficos & Insights:** Comparativo semestral Receitas vs Despesas, gráfico Donut por categoria e Ranking de gastos por banco.

---

## 📁 Estrutura do Repositório

```text
SyncPay_Website/
├── supabase_schema.sql       # Schema de referência e políticas RLS (idempotente)
└── frontend/                 # Root Directory configurado na Vercel
    ├── vercel.json           # Rewrites SPA e headers de segurança
    ├── public/               # Favicon e logotipo oficial do SyncPay
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.tsx
    │   │   ├── Hero.tsx
    │   │   ├── HowItWorks.tsx
    │   │   ├── Features.tsx
    │   │   ├── WaitlistModal.tsx
    │   │   ├── AuthModal.tsx
    │   │   ├── ApkDownloadModal.tsx
    │   │   ├── Footer.tsx
    │   │   └── dashboard/    # Workspace autenticado (Overview, Extrato, Contas, Limites, Gráficos)
    │   ├── context/          # AuthContext & FinanceContext (Supabase + Realtime)
    │   ├── lib/              # supabase.ts, apkRelease.ts, financeUtils.ts
    │   └── types/            # Contratos TypeScript espelhados com o app SmartFinance
    └── package.json
```

---

## 🚀 Como Executar Localmente

```bash
cd frontend
npm install
npm run dev
```

Crie um arquivo `.env` dentro de `frontend/`:
```env
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon_supabase
```

### Build e Lint
```bash
npm run lint
npm run build
```

---

## 🛡️ Banco de Dados e RLS (Supabase)

O painel web utiliza as tabelas `profiles`, `accounts`, `transactions`, `budgets` e `waitlist` com **Row Level Security (RLS)** garantindo acesso apenas ao `auth.uid()` autenticado. Consulte [`supabase_schema.sql`](./supabase_schema.sql) para provisionar ou atualizar tabelas e políticas no SQL Editor do Supabase.

---

## 👨‍💻 Autor

**Miguel Nunes**  
GitHub: [@Miguel-Ankido](https://github.com/Miguel-Ankido)
