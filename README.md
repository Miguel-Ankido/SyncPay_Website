# ⚡ SyncPay Website — Landing Page (100% Serverless)

Repositório oficial da **Landing Page moderna e 100% Serverless** do aplicativo **SyncPay (SmartFinance)**.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Vercel-Deployment-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

---

## 🎯 Arquitetura Serverless

Para garantir **velocidade instantânea, alta disponibilidade e custo zero**, adotamos uma arquitetura totalmente desacoplada e sem servidores dedicados:

- **Frontend (Landing Page):** Construído com React, TypeScript, Tailwind CSS e Vite. Otimizado para hospedagem instantânea na **Vercel** ou **Netlify**.
- **Lista de Espera iOS (Waitlist):** Comunicação direta via `@supabase/supabase-js` gravando na tabela `waitlist` do Supabase com validações e proteção contra e-mails duplicados.
- **Distribuição do APK Android:** Download direto e de alta velocidade através do **GitHub Releases** oficial do projeto SmartFinance.

---

## 📁 Estrutura do Repositório

```text
SyncPay_Website/
└── frontend/
    ├── public/               # Favicon e logotipo oficial do SyncPay
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.tsx        # Navegação superior e botão rápido de download
    │   │   ├── Hero.tsx          # Seção principal com CTAs e download direto do GitHub
    │   │   ├── HowItWorks.tsx    # Passo a passo visual de funcionamento
    │   │   ├── Features.tsx      # Pilares do app e selos de segurança
    │   │   ├── WaitlistModal.tsx # Inscrição na waitlist conectada diretamente ao Supabase
    │   │   └── Footer.tsx        # Links e direitos reservados
    │   ├── lib/
    │   │   └── supabase.ts       # Inicialização do cliente Supabase (@supabase/supabase-js)
    │   ├── App.tsx               # Componente raiz com contagem dinâmica via GitHub API
    │   └── index.css             # Estilização com design system dark mode
    ├── tailwind.config.js        # Cores: Dark slate (#0F172A), Neon green (#A3E635), Purple (#A855F7)
    ├── .env.example              # Modelo das variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
    └── package.json
```

---

## 🚀 Como Executar Localmente

### 1. Instalar dependências
```bash
cd frontend
npm install
```

### 2. Configurar variáveis de ambiente
Crie um arquivo `.env` na raiz da pasta `frontend/`:
```env
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon_supabase
```

### 3. Iniciar o servidor de desenvolvimento
```bash
npm run dev
```
Acesse no seu navegador: **`http://localhost:5173`**

### 4. Build de Produção
```bash
npm run build
```

---

## 🌐 Deploy na Vercel

1. Importe o repositório **`SyncPay_Website`** no dashboard da **Vercel**.
2. Defina o **Root Directory** como `frontend`.
3. Adicione as variáveis de ambiente em **Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Clique em **Deploy**. A cada `git push`, o site é atualizado automaticamente!

---

## 👨‍💻 Autor

**Miguel Nunes**  
GitHub: [@Miguel-Ankido](https://github.com/Miguel-Ankido)
