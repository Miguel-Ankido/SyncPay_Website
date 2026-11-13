const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Diretórios de dados e downloads
const DATA_DIR = path.join(__dirname, 'data');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const WAITLIST_FILE = path.join(DATA_DIR, 'waitlist.json');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');

// Garantir que as pastas existam
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(DOWNLOADS_DIR)) {
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
}

// Inicializar arquivos JSON se não existirem
if (!fs.existsSync(WAITLIST_FILE)) {
  fs.writeFileSync(WAITLIST_FILE, JSON.stringify([], null, 2), 'utf-8');
}
if (!fs.existsSync(STATS_FILE)) {
  fs.writeFileSync(STATS_FILE, JSON.stringify({ downloads: 0 }, null, 2), 'utf-8');
}

// Middlewares
app.use(cors({
  origin: '*', // Permite requisições do frontend
  methods: ['GET', 'POST', 'DELETE'],
}));
app.use(express.json());

// Helper para ler e escrever stats
function incrementDownloadCount() {
  try {
    const raw = fs.readFileSync(STATS_FILE, 'utf-8');
    const stats = JSON.parse(raw);
    stats.downloads = (stats.downloads || 0) + 1;
    stats.lastDownloadAt = new Date().toISOString();
    fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2), 'utf-8');
    return stats.downloads;
  } catch (err) {
    console.error('Erro ao atualizar estatísticas:', err);
    return null;
  }
}

// Helper para ler waitlist
function getWaitlistData() {
  try {
    if (!fs.existsSync(WAITLIST_FILE)) return [];
    const content = fs.readFileSync(WAITLIST_FILE, 'utf-8');
    return JSON.parse(content || '[]');
  } catch (e) {
    return [];
  }
}

// --- ROTAS DA API ---

// 1. Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'SyncPay Website API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// 2. Download do APK Android
app.get('/api/download/android', (req, res) => {
  const apkFileName = 'SyncPay-Android.apk';
  const apkFilePath = path.join(DOWNLOADS_DIR, apkFileName);

  let targetPath = apkFilePath;
  if (!fs.existsSync(targetPath)) {
    const files = fs.readdirSync(DOWNLOADS_DIR).filter(f => f.endsWith('.apk'));
    if (files.length > 0) {
      targetPath = path.join(DOWNLOADS_DIR, files[0]);
    } else {
      return res.status(404).json({
        error: 'APK_NOT_FOUND',
        message: 'O ficheiro de instalação .apk ainda não foi colocado na pasta backend/downloads.',
        instructions: 'Coloque o ficheiro SyncPay-Android.apk na pasta backend/downloads/ para habilitar o download.'
      });
    }
  }

  // Incrementa contador de downloads
  incrementDownloadCount();

  // Cabeçalhos de download seguro
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(targetPath)}"`);

  res.download(targetPath, path.basename(targetPath), (err) => {
    if (err) {
      console.error('Erro durante o streaming do download:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Erro ao transferir o ficheiro APK.' });
      }
    }
  });
});

// 3. Inscrição na Lista de Espera iOS (POST)
app.post('/api/waitlist', (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Por favor, informe um endereço de e-mail válido.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Formato de e-mail inválido.',
      });
    }

    const waitlist = getWaitlistData();

    // Verifica se já está cadastrado
    const alreadyRegistered = waitlist.some((item) => item.email === cleanEmail);
    if (alreadyRegistered) {
      return res.status(200).json({
        success: true,
        alreadyRegistered: true,
        message: 'Este e-mail já está inscrito na lista de espera do iOS! Avisaremos assim que lançarmos.',
      });
    }

    // Adiciona o novo registro
    const newEntry = {
      id: waitlist.length + 1,
      email: cleanEmail,
      platform: 'iOS',
      createdAt: new Date().toISOString(),
      userAgent: req.headers['user-agent'] || 'unknown',
    };

    waitlist.push(newEntry);
    fs.writeFileSync(WAITLIST_FILE, JSON.stringify(waitlist, null, 2), 'utf-8');

    return res.status(201).json({
      success: true,
      message: '🎉 Obrigado pelo interesse! Seu e-mail foi adicionado com sucesso à lista de espera do SyncPay para iOS.',
    });
  } catch (err) {
    console.error('Erro ao processar waitlist:', err);
    return res.status(500).json({
      success: false,
      message: 'Ocorreu um erro interno ao salvar sua inscrição. Tente novamente mais tarde.',
    });
  }
});

// 4. CONSULTAR A WAITLIST (GET) -> Retorna todos os emails inscritos
app.get('/api/waitlist', (req, res) => {
  try {
    const waitlist = getWaitlistData();
    res.json({
      success: true,
      total: waitlist.length,
      waitlist: waitlist,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Erro ao consultar a lista de espera.' });
  }
});

// 5. EXPORTAR WAITLIST EM CSV
app.get('/api/waitlist/export', (req, res) => {
  try {
    const waitlist = getWaitlistData();
    let csv = 'ID,Email,Plataforma,Data de Cadastro,User Agent\n';
    
    waitlist.forEach(item => {
      const formattedDate = new Date(item.createdAt).toLocaleString('pt-BR');
      csv += `"${item.id}","${item.email}","${item.platform}","${formattedDate}","${(item.userAgent || '').replace(/"/g, '""')}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="waitlist-syncpay-ios.csv"');
    res.status(200).send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao exportar CSV.' });
  }
});

// 6. Painel Visual HTML Rápido para o Admin ver os emails no navegador: http://localhost:5000/waitlist
app.get('/waitlist', (req, res) => {
  const waitlist = getWaitlistData();
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>SyncPay - Lista de Espera iOS</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0F172A; color: #F8FAFC; padding: 40px; margin: 0; }
        .container { max-width: 900px; margin: 0 auto; background: #1E293B; border-radius: 16px; padding: 32px; border: 1px solid #334155; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; padding-bottom: 20px; margin-bottom: 24px; }
        h1 { margin: 0; font-size: 24px; color: #A3E635; }
        .badge { background: #A855F7; color: white; padding: 4px 12px; border-radius: 9999px; font-weight: bold; font-size: 14px; }
        .btn { background: #A3E635; color: #0F172A; text-decoration: none; padding: 10px 18px; border-radius: 10px; font-weight: bold; font-size: 14px; transition: 0.2s; display: inline-flex; align-items: center; gap: 8px; }
        .btn:hover { background: #84CC16; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px; }
        th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid #334155; }
        th { color: #94A3B8; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; }
        tr:hover { background: rgba(255,255,255,0.02); }
        .empty { text-align: center; color: #94A3B8; padding: 40px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div>
            <h1>SyncPay • Lista de Espera iOS</h1>
            <p style="color: #94A3B8; margin: 6px 0 0 0; font-size: 14px;">Total de usuários interessados: <strong style="color: white;">${waitlist.length}</strong></p>
          </div>
          <div>
            <a href="/api/waitlist/export" class="btn">📥 Baixar Lista (CSV)</a>
          </div>
        </div>

        ${waitlist.length === 0 ? `
          <div class="empty">Nenhum e-mail cadastrado na lista de espera até o momento.</div>
        ` : `
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>E-mail</th>
                <th>Plataforma</th>
                <th>Data de Inscrição</th>
              </tr>
            </thead>
            <tbody>
              ${waitlist.map((item, idx) => `
                <tr>
                  <td style="color: #64748B;">${idx + 1}</td>
                  <td style="font-weight: 600; color: #F1F5F9;">${item.email}</td>
                  <td><span class="badge" style="font-size: 11px; padding: 2px 8px;">${item.platform || 'iOS'}</span></td>
                  <td style="color: #94A3B8;">${new Date(item.createdAt).toLocaleString('pt-BR')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    </body>
    </html>
  `;
  res.send(html);
});

// 7. Estatísticas da Landing Page (Total de Downloads & Waitlist)
app.get('/api/stats', (req, res) => {
  try {
    const waitlist = getWaitlistData();
    let stats = { downloads: 0 };
    if (fs.existsSync(STATS_FILE)) {
      stats = JSON.parse(fs.readFileSync(STATS_FILE, 'utf-8'));
    }

    res.json({
      downloads: stats.downloads || 0,
      waitlistCount: waitlist.length,
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar métricas.' });
  }
});

// Inicialização do servidor
app.listen(PORT, () => {
  console.log(`\n==========================================`);
  console.log(`🚀 SyncPay Backend API rodando com sucesso!`);
  console.log(`📡 URL Local: http://localhost:${PORT}`);
  console.log(`📦 Rota Download APK: http://localhost:${PORT}/api/download/android`);
  console.log(`🍎 Rota Waitlist (API JSON): http://localhost:${PORT}/api/waitlist`);
  console.log(`📊 Painel Waitlist (Navegador): http://localhost:${PORT}/waitlist`);
  console.log(`📥 Exportar Waitlist (CSV): http://localhost:${PORT}/api/waitlist/export`);
  console.log(`==========================================\n`);
});
