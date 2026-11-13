# ⚡ SyncPay Website — Landing Page & Backend API

Repositório oficial do **site promocional e API de distribuição** do aplicativo **SyncPay (SmartFinance)**.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
</p>

---

## 🎯 Sobre o Projeto

O **SyncPay Website** foi desenvolvido para apresentar os recursos do SyncPay e oferecer canais diretos de conversão:
- **Download direto e seguro do arquivo `.apk`** para Android através do backend Node.js.
- **Lista de espera para iOS (TestFlight)** com validação de e-mails, prevenção de duplicatas e exportação em CSV.
- **Painel administrativo rápido** para visualizar os usuários interessados.

---

## 📁 Estrutura do Repositório

```text
SyncPay_Website/
├── backend/
│   ├── data/                 # Armazenamento JSON local (waitlist.json, stats.json)
│   ├── downloads/            # Diretório de distribuição segura do APK
│   ├── server.js             # API Express com rotas de download, waitlist e stats
│   ├── .env.example          # Modelo de configuração de portas e CORS
│   └── package.json
│
└── frontend/
    ├── public/               # Favicon e logotipo oficial do SyncPay
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.tsx      # Navegação superior e botão rápido de download
    │   │   ├── Hero.tsx        # Seção principal de alto impacto e CTAs
    │   │   ├── HowItWorks.tsx  # Passo a passo em 3 etapas com simulação
    │   │   ├── Features.tsx    # 3 pilares do app + segurança FLAG_SECURE
    │   │   ├── WaitlistModal.tsx # Modal interativo da lista de espera iOS
    │   │   └── Footer.tsx      # Links e copyright de 2026
    │   ├── App.tsx           # Componente raiz com integrações de API
    │   └── index.css         # Diretivas Tailwind e estilização dark mode
    ├── tailwind.config.js    # Design system (#0F172A, verde neon #A3E635, roxo #A855F7)
    └── package.json
```

---

## 🚀 Como Executar Localmente

### 1. Backend (API)
```bash
cd backend
npm install
npm run dev
# Ou: node server.js
```
O servidor iniciará em `http://localhost:5000`.

#### Rotas disponíveis:
| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status de saúde da API |
| `GET` | `/api/download/android` | Download direto do pacote `SyncPay-Android.apk` |
| `POST` | `/api/waitlist` | Cadastro de e-mail na lista de espera iOS |
| `GET` | `/api/waitlist` | Lista JSON de todos os e-mails cadastrados |
| `GET` | `/api/waitlist/export` | Exportação de inscritos em formato `.csv` |
| `GET` | `/waitlist` | Painel visual rápido no navegador |
| `GET` | `/api/stats` | Contador de downloads e inscritos |

---

### 2. Frontend (Landing Page)
```bash
cd frontend
npm install
npm run dev
```
Acesse no navegador: **`http://localhost:5173`**

---

## 🛡️ Notas de Segurança e Distribuição

- O arquivo `.apk` de produção tem cerca de 170 MB. Por limites do GitHub (máximo de 100 MB por arquivo), arquivos binários `.apk` estão ignorados no `.gitignore`.
- Para disponibilizar o download no backend, basta colocar o ficheiro compilado com o nome `SyncPay-Android.apk` dentro da pasta `backend/downloads/`.

---

## 👨‍💻 Autor

**Miguel Nunes**  
GitHub: [@Miguel-Ankido](https://github.com/Miguel-Ankido)
