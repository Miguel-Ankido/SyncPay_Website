import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Features } from './components/Features';
import { HowItWorks } from './components/HowItWorks';
import { WaitlistModal } from './components/WaitlistModal';
import { Footer } from './components/Footer';

const API_BASE_URL = 'http://localhost:5000/api';

export function App() {
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);
  const [downloadCount, setDownloadCount] = useState(0);

  // Busca estatísticas iniciais da API
  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/stats`);
      if (res.ok) {
        const data = await res.json();
        setDownloadCount(data.downloads || 0);
      }
    } catch {
      // Backend pode ainda não estar rodando localmente
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Dispara o download seguro do APK através do backend
  const handleDownloadApk = () => {
    const downloadUrl = `${API_BASE_URL}/download/android`;
    
    // Abre a rota de streaming do APK
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', 'SyncPay-Android.apk');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Incrementa visualmente após 1.5 segundo
    setTimeout(() => {
      fetchStats();
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col font-sans selection:bg-neon selection:text-slate-950">
      {/* Barra de Navegação */}
      <Navbar 
        onOpenWaitlist={() => setIsWaitlistOpen(true)}
        onDownloadApk={handleDownloadApk}
      />

      {/* Conteúdo Principal */}
      <main className="flex-grow">
        <Hero 
          onDownloadApk={handleDownloadApk}
          onOpenWaitlist={() => setIsWaitlistOpen(true)}
          downloadCount={downloadCount}
        />
        
        {/* Como Funciona */}
        <HowItWorks />

        {/* Recursos Principais & Segurança */}
        <Features />
      </main>

      {/* Rodapé */}
      <Footer />

      {/* Modal de Lista de Espera do iOS */}
      <WaitlistModal
        isOpen={isWaitlistOpen}
        onClose={() => setIsWaitlistOpen(false)}
        onSuccess={() => fetchStats()}
      />
    </div>
  );
}

export default App;
