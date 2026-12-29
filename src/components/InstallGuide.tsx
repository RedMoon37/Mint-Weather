import { useState } from 'react';
import { Check, Copy, Download, FolderInput, GitBranch, RefreshCw, Terminal } from 'lucide-react';
import type { AppletConfig } from '../types/applet';

interface InstallGuideProps {
  config: AppletConfig;
  onDownloadZip: () => void;
}

function CommandBlock({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-[#2d343e] bg-[#111518] p-3.5">
      <pre className="overflow-x-auto font-mono text-xs leading-6 text-[#cde6bf]">
        <code>{command}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        className="flex shrink-0 items-center gap-1 rounded-md border border-[#2f3640] bg-[#1c2127] px-2.5 py-1.5 text-[11px] font-medium text-[#c8cfd8] transition-colors hover:text-white"
      >
        {copied ? <Check size={12} className="text-[#78c94b]" /> : <Copy size={12} />}
        {copied ? 'Kopyalandı' : 'Kopyala'}
      </button>
    </div>
  );
}

export function InstallGuide({ config, onDownloadZip }: InstallGuideProps) {
  const uuid =
    config.uuid.trim().replace(/[^A-Za-z0-9@._-]/g, '-') || 'Mint-Weather@RedMoon37';
  const repoSlug = config.githubRepo.trim() || 'RedMoon37/Mint-Weather';
  const branch = config.githubBranch.trim() || 'main';

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#262c34] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Linux Mint Kurulum & GitHub Güncelleme Rehberi
          </h1>
          <p className="max-w-2xl text-sm text-[#98a2ae]">
            <span className="font-medium text-white">{config.name}</span> ({uuid}) paketini ister
            doğrudan ZIP ile ister GitHub deposu üzerinden otomatik güncellemeyle kurabilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="flex items-center gap-2 rounded-lg bg-[#69b53f] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5ca335] whitespace-nowrap shrink-0"
        >
          <Download size={14} />
          {uuid}.zip İndir
        </button>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-relaxed text-amber-100">
        <strong className="text-white">Önemli Not:</strong> Bu web arayüzünün kaynak deposu
        (React/Vite dosyaları) doğrudan Cinnamon’a kurulamaz. Cinnamon panelinde çalışması için{' '}
        <strong className="text-white">{uuid}.zip</strong> içinden çıkan gerçek applet dosyalarını
        (<code className="font-mono text-xs text-white">metadata.json</code>,{' '}
        <code className="font-mono text-xs text-white">applet.js</code>,{' '}
        <code className="font-mono text-xs text-white">assets/</code>,{' '}
        <code className="font-mono text-xs text-white">horizons/</code>,{' '}
        <code className="font-mono text-xs text-white">icons/</code>) kullanmanız gerekir.
      </div>

      <div className="space-y-4">
        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <Terminal size={16} className="text-[#78c94b]" />
            <h2>01. Hızlı Kurulum (ZIP ile)</h2>
          </div>
          <CommandBlock
            command={`cd ~/İndirilenler
unzip -o ${uuid}.zip
cd ${uuid}
chmod +x install.sh map-picker.py
./install.sh`}
          />
        </div>

        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <GitBranch size={16} className="text-[#78c94b]" />
            <h2>02. GitHub Üzerinden Kurulum & Otomatik Güncelleme</h2>
          </div>
          <p className="text-sm leading-relaxed text-[#a6b0bc]">
            ZIP’ten çıkan <code className="font-mono text-xs text-white">{uuid}/</code> klasörünü
            kendi GitHub deponuza gönderdikten sonra Linux Mint bilgisayarınıza tek komutla
            kurabilirsiniz:
          </p>
          <CommandBlock
            command={`rm -rf ~/.local/share/cinnamon/applets/${uuid}
git clone -b ${branch} https://github.com/${repoSlug}.git ~/.local/share/cinnamon/applets/${uuid}
chmod +x ~/.local/share/cinnamon/applets/${uuid}/map-picker.py`}
          />
          <p className="text-sm leading-relaxed text-[#a6b0bc]">
            Applet’i elle güncellemek için terminalde şu komutu da çalıştırabilirsiniz:
          </p>
          <CommandBlock
            command={`cd ~/.local/share/cinnamon/applets/${uuid} && git pull && dbus-send --session --dest=org.Cinnamon --type=method_call /org/Cinnamon org.Cinnamon.ReloadXlet string:'${uuid}' string:'APPLET'`}
          />
        </div>

        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <RefreshCw size={16} className="text-[#78c94b]" />
            <h2>03. Uygulama İçi Otomatik Güncelleme Nasıl Çalışır?</h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#a6b0bc]">
            <li>
              Açılır menünün en altındaki <strong className="text-white">GitHub’dan Güncelle</strong>{' '}
              düğmesi <code className="font-mono text-xs text-white">git pull</code> çalıştırıp
              değişiklik varsa applet’i D-Bus üzerinden otomatik olarak yeniden yükler.
            </li>
            <li>
              <strong className="text-white">Otomatik güncelleme kontrolü</strong> açıksa günde bir
              kez arka planda kontrol yapar; yeni sürüm algılandığında masaüstü bildirimi gösterir
              ve <code className="font-mono text-xs text-white">.git</code> kurulumlarında otomatik
              günceller.
            </li>
            <li>
              ZIP kurulumlarında ise <strong className="text-white">Kimlik</strong> sekmesinde
              tanımladığınız GitHub deposundaki{' '}
              <code className="font-mono text-xs text-white">metadata.json</code> sürümünü kontrol
              ederek yeni sürüm bildirimi verir.
            </li>
          </ul>
        </div>

        <div className="space-y-3 rounded-xl border border-[#2a3038] bg-[#191d22] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <FolderInput size={16} className="text-[#78c94b]" />
            <h2>04. Panele Ekleme, Harita Seçici & Sorun Giderme</h2>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#a6b0bc]">
            <li>
              Cinnamon’u yenilemek için <strong className="text-white">Alt + F2</strong> →{' '}
              <code className="font-mono text-xs text-white">r</code> → Enter yapın.
            </li>
            <li>
              <strong className="text-white">Sistem Ayarları → Appletler</strong> bölümünde{' '}
              <strong className="text-white">{config.name}</strong>’ı seçip panelinize ekleyin.
            </li>
            <li>Etkileşimli harita görünümü için gerekirse WebKit2 paketini kurun:</li>
          </ol>
          <CommandBlock command="sudo apt install gir1.2-webkit2-4.1" />
          <p className="text-sm leading-relaxed text-[#a6b0bc]">Hata kaydını görmek için:</p>
          <CommandBlock command={`grep -i ${uuid} ~/.xsession-errors | tail -n 30`} />
        </div>
      </div>
    </section>
  );
}
